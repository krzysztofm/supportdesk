"""Run against a local SupportDesk instance with existing USER and ADMIN accounts.

Creates two test tickets; no existing data is deleted or reassigned.
"""
import getpass
import json
import os
import urllib.error
import urllib.request
from uuid import uuid4

BASE = os.environ.get('SUPPORTDESK_URL', 'http://localhost:8081').rstrip('/')


def request(method, path, expected, token=None, data=None):
    headers = {'Accept': 'application/json'}
    if token:
        headers['Authorization'] = f'Bearer {token}'
    body = None
    if data is not None:
        headers['Content-Type'] = 'application/json'
        body = json.dumps(data).encode()
    req = urllib.request.Request(BASE + path, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=15) as response:
            code, content = response.status, response.read()
    except urllib.error.HTTPError as error:
        code, content = error.code, error.read()
    if code != expected:
        raise RuntimeError(f'{method} {path}: expected {expected}, got {code}')
    if code >= 400:
        return None
    return json.loads(content)


def login(email, password, admin):
    token = request('POST', '/api/login', 200, data={'email': email, 'password': password})['token']
    profile = request('GET', '/api/me', 200, token)
    if ('ROLE_ADMIN' in profile['roles']) != admin:
        raise RuntimeError(f'Unexpected role for {email}')
    return token, profile['email']


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def main():
    user_email = os.environ.get('SUPPORTDESK_USER', 'user@example.test')
    admin_email = os.environ.get('SUPPORTDESK_ADMIN', 'admin@example.test')
    user, user_email = login(user_email, getpass.getpass(f'{user_email} password: '), False)
    admin, admin_email = login(admin_email, getpass.getpass(f'{admin_email} password: '), True)
    prefix = f'Access test {uuid4().hex[:8]}'
    request('GET', '/api/tickets', 401)
    request('GET', '/api/tickets', 401, 'invalid-token')
    request('POST', '/api/tickets', 401, data={'title': 'Unauthorized ticket'})
    for invalid_title in (None, '', '   ', 'x' * 256, 123):
        request('POST', '/api/tickets', 400, user, {'title': invalid_title})
    request('POST', '/api/tickets', 400, user, [])
    own = request('POST', '/api/tickets', 201, user, {'title': prefix + ' user', 'ownerEmail': admin_email})
    other = request('POST', '/api/tickets', 201, admin, {'title': prefix + ' admin'})
    check(own['ownerEmail'] == user_email, 'Owner must come from authentication, not input')
    check(other['ownerEmail'] == admin_email, 'Admin ticket owner mismatch')
    own_path, other_path = f"/api/tickets/{own['id']}", f"/api/tickets/{other['id']}"
    user_list = request('GET', '/api/tickets', 200, user)
    check(own['id'] in {ticket['id'] for ticket in user_list}, 'Own ticket missing')
    check(all(ticket['ownerEmail'] == user_email for ticket in user_list), 'Foreign or unassigned ticket exposed')
    admin_ids = {ticket['id'] for ticket in request('GET', '/api/tickets', 200, admin)}
    check({own['id'], other['id']} <= admin_ids, 'Admin cannot list both tickets')
    request('PATCH', other_path, 404, user, {'title': 'Unauthorized change'})
    request('PATCH', own_path, 400, user, {'title': ''})
    request('PATCH', own_path, 200, user, {'title': prefix + ' edited'})
    request('PATCH', own_path + '/status', 400, admin, {'status': 'invalid'})
    for path in (own_path, other_path):
        request('PATCH', path + '/status', 403, user, {'status': 'in_progress'})
        request('PATCH', path + '/close', 403, user)
    request('PATCH', own_path + '/status', 200, admin, {'status': 'in_progress'})
    request('PATCH', own_path, 403, user, {'title': 'Unauthorized change'})
    request('PATCH', own_path + '/close', 200, admin)
    request('PATCH', own_path + '/status', 409, admin, {'status': 'in_progress'})
    request('PATCH', own_path, 403, user, {'title': 'Unauthorized change'})
    request('PATCH', own_path, 200, admin, {'title': prefix + ' resolved'})
    request('PATCH', own_path + '/status', 200, admin, {'status': 'open'})
    request('PATCH', own_path, 200, user, {'title': prefix + ' reopened'})
    request('GET', '/api/admin/users', 403, user)
    request('GET', '/api/admin/users', 200, admin)
    print('Ticket access API tests passed.')
    print(f'Test ticket IDs: {own["id"]}, {other["id"]}')


if __name__ == '__main__':
    main()
