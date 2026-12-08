"""Verify admin user management against local demo accounts.

Creates one uniquely named regular test account; no existing accounts are changed.
"""
import getpass
import os
import secrets
from uuid import uuid4

from ticket_access import check, login, request


def main():
    user_email = os.environ.get('SUPPORTDESK_USER', 'user@example.test')
    admin_email = os.environ.get('SUPPORTDESK_ADMIN', 'admin@example.test')
    user, _ = login(user_email, getpass.getpass(f'{user_email} password: '), False)
    admin, _ = login(admin_email, getpass.getpass(f'{admin_email} password: '), True)
    actor = request('GET', '/api/me', 200, admin)
    base = '/api/admin/users'
    email = f'admin-test-{uuid4().hex[:12]}@example.test'
    password = secrets.token_urlsafe(24)
    replacement = secrets.token_urlsafe(24)
    data = {'email': email, 'password': password, 'role': 'ROLE_USER'}

    request('POST', base, 401, data=data)
    request('POST', base, 403, user, data)
    request('GET', base, 403, user)
    request('POST', base, 400, admin, {**data, 'email': 'invalid'})
    request('POST', base, 400, admin, {**data, 'password': 'short'})
    request('POST', base, 400, admin, {**data, 'role': 'ROLE_SUPER_ADMIN'})
    created = request('POST', base, 201, admin, {**data, 'email': email.upper()})
    check(set(created) == {'id', 'email', 'roles'}, 'Unexpected account fields')
    check(created['email'] == email and created['roles'] == ['ROLE_USER'], 'Wrong created account')
    request('POST', base, 409, admin, data)
    path = f'{base}/{created["id"]}'
    request('PATCH', path, 403, user, {'role': 'ROLE_ADMIN'})
    request('PATCH', f'{base}/{actor["id"]}', 403, admin, {'role': 'ROLE_USER'})
    request('PATCH', path, 400, admin, {'role': 'ROLE_USER', 'email': 'another@example.test'})
    request('PATCH', path, 400, admin, {'role': 'ROLE_USER', 'password': None})
    test_token, _ = login(email, password, False)
    request('GET', base, 403, test_token)
    promoted = request('PATCH', path, 200, admin, {'role': 'ROLE_ADMIN'})
    check('ROLE_ADMIN' in promoted['roles'], 'Promotion failed')
    elevated_token, _ = login(email, password, True)
    request('GET', base, 200, elevated_token)
    demoted = request('PATCH', path, 200, admin, {'role': 'ROLE_USER', 'password': replacement})
    check(demoted['roles'] == ['ROLE_USER'], 'Demotion failed')
    request('GET', base, 403, elevated_token)
    request('POST', '/api/login', 401, data={'email': email, 'password': password})
    login(email, replacement, False)
    users = request('GET', base, 200, admin)
    check(any(account['id'] == created['id'] for account in users), 'New account missing from list')
    check(all(set(account) == {'id', 'email', 'roles'} for account in users), 'Sensitive fields exposed')
    print('Admin user management API tests passed.')
    print(f'Test user ID: {created["id"]} ({email})')


if __name__ == '__main__':
    main()
