import concurrent.futures
import http.cookiejar
import json
import urllib.error
import urllib.request

import sys, uuid
from decimal import Decimal
ROOT = sys.argv[1].rstrip('/') + '/api'


class Client:
    def __init__(self):
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        status, data = self.request('GET', '/auth/csrf')
        assert status == 200
        self.csrf = data['token']

    def request(self, method, path, body=None):
        headers = {'Accept-Language': getattr(self, 'language', 'en')}
        if method not in ('GET', 'HEAD'):
            headers['X-XSRF-TOKEN'] = self.csrf
        data = None
        if body is not None:
            headers['Content-Type'] = 'application/json'
            data = json.dumps(body).encode()
        request = urllib.request.Request(ROOT + path, method=method, headers=headers, data=data)
        try:
            response = self.opener.open(request, timeout=15)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            raw = response.read()
            return response.status, json.loads(raw) if raw else None



def register(prefix):
    client = Client()
    assert client.request('POST', '/auth/register', {'email': prefix+'-'+uuid.uuid4().hex+'@example.invalid', 'password':'integration-test-password'})[0] == 201
    return client

a = register('transfer-a'); b = register('transfer-b')
assert Client().request('GET', '/wallet-transfers')[0] == 401
source = a.request('POST','/wallets', {'name':'Bank','openingBalance':1000})[1]['id']
destination = a.request('POST','/wallets', {'name':'Cash','openingBalance':100})[1]['id']
foreign = b.request('GET','/wallets')[1][0]['id']
def balances():
    return {w['id']: Decimal(str(w['balance'])) for w in a.request('GET','/wallets')[1]}
before = balances()
summary = a.request('GET','/expenses/summary?month=2026-12')[1]
expenses = a.request('GET','/expenses')[1]
body = dict(sourceWalletId=source, destinationWalletId=destination, amount=250.25, transferDate='2026-12-03', description='ATM withdrawal', requestId=str(uuid.uuid4()))
# Concurrent retry must result in exactly one record.
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
    results = list(pool.map(lambda _: a.request('POST','/wallet-transfers',body), range(2)))
assert all(status == 201 for status, data in results), results
assert results[0][1]['id'] == results[1][1]['id'], results
assert len(a.request('GET','/wallet-transfers')[1]) == 1
assert b.request('GET','/wallet-transfers')[1] == []
after = balances()
assert after[source] == before[source] - Decimal('250.25')
assert after[destination] == before[destination] + Decimal('250.25')
assert sum(before.values()) == sum(after.values())
assert a.request('GET','/expenses/summary?month=2026-12')[1] == summary
assert a.request('GET','/expenses')[1] == expenses
assert a.request('POST','/wallet-transfers', dict(body, amount=1))[0] == 409
for changes, expected in [({'sourceWalletId':foreign},404), ({'destinationWalletId':foreign},404), ({'destinationWalletId':source},400), ({'amount':0},400), ({'amount':-1},400), ({'amount':0.001},400), ({'amount':10000000000},400), ({'transferDate':'2026-02-30'},400), ({'transferDate':'1899-12-31'},400), ({'description':'x'*201},400), ({'requestId':'invalid'},400)]:
    invalid = dict(body, requestId=str(uuid.uuid4())); invalid.update(changes)
    status, data = a.request('POST','/wallet-transfers',invalid)
    assert status == expected, (changes,status,data)
assert balances() == after
assert len(a.request('GET','/wallet-transfers')[1]) == 1
# A reverse transfer corrects a record without changing total funds or reports.
reverse = dict(body, sourceWalletId=destination, destinationWalletId=source, requestId=str(uuid.uuid4()), description='Correction')
assert a.request('POST','/wallet-transfers',reverse)[0] == 201
assert balances() == before
assert a.request('GET','/expenses/summary?month=2026-12')[1] == summary
print('PASS: ownership, input validation, atomic balances, unchanged reports, concurrent retries and reversal')
