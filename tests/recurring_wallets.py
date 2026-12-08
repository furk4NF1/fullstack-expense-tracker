import concurrent.futures
import http.cookiejar
import json
import urllib.error
import urllib.request

import sys, uuid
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


a=Client(); b=Client()
for c in (a,b):
 assert c.request('POST','/auth/register',{'email':'recurring-'+uuid.uuid4().hex+'@example.invalid','password':'test-recurring-password'})[0]==201
wallets=a.request('GET','/wallets')[1];general=next(w['id'] for w in wallets if w['defaultWallet'])
old=a.request('GET','/recurring-transactions')[1]
for row in old:
 assert row['walletId']==general and row['defaultWallet']
cat=a.request('GET','/categories')[1][0]['id']
foreign=b.request('GET','/wallets')[1][0]['id']
bank=a.request('POST','/wallets',{'name':'Bank','openingBalance':100})[1]['id']
cash=a.request('POST','/wallets',{'name':'Cash','openingBalance':0})[1]['id']
body={'type':'INCOME','amount':50,'description':'Salary','categoryId':cat,'dayOfMonth':31,'walletId':bank}
status,t=a.request('POST','/recurring-transactions',body);assert status==201,(status,t)
assert t['walletId']==bank
path='/recurring-transactions/'+str(t['id'])
assert a.request('POST',path+'/apply?month=2026-02')[1]['created']
e=a.request('GET','/expenses')[1][0];assert e['walletId']==bank and e['expenseDate']=='2026-02-28'
status,t=a.request('PUT',path,dict(body,walletId=cash));assert status==200 and t['walletId']==cash
assert not a.request('POST',path+'/apply?month=2026-02')[1]['created']
assert a.request('GET','/expenses')[1][0]==e
assert a.request('POST',path+'/apply?month=2026-03')[1]['created']
assert next(x for x in a.request('GET','/expenses')[1] if x['expenseDate']=='2026-03-31')['walletId']==cash
no_wallet={k:v for k,v in body.items() if k!='walletId'}
assert a.request('PUT',path,no_wallet)[1]['walletId']==cash
assert a.request('POST','/recurring-transactions',dict(no_wallet,description='Default'))[1]['walletId']==general
assert a.request('POST','/recurring-transactions',dict(body,walletId=foreign))[0]==404
assert a.request('PUT',path,dict(body,walletId=foreign))[0]==404
assert b.request('PUT',path,body)[0]==404
assert b.request('POST',path+'/apply?month=2026-04')[0]==404
assert Client().request('GET','/recurring-transactions')[0]==401
res=a.request('POST','/recurring-transactions/apply?month=2026-04');assert res[0]==200,res
rows=a.request('GET','/expenses')[1]
assert next(x for x in rows if x['expenseDate']=='2026-04-30' and x['description']=='Salary')['walletId']==cash
assert a.request('POST','/recurring-transactions/apply?month=2026-04')[1]['createdCount']==0
balances={w['id']:float(w['balance']) for w in a.request('GET','/wallets')[1]}
assert balances[bank]==150 and balances[cash]==100,balances
print('PASS: legacy migration, wallet ownership, create/update defaults, past records preserved, single/bulk apply and duplicate protection')
