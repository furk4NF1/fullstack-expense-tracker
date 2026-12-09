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
 assert c.request('POST','/auth/register',{'email':'statement-'+uuid.uuid4().hex+'@example.invalid','password':'statement-test-password'})[0]==201
bank=a.request('POST','/wallets',{'name':'Bank','openingBalance':100})[1]['id']
cash=a.request('POST','/wallets',{'name':'Cash','openingBalance':0})[1]['id']
cat=a.request('GET','/categories')[1][0]['id']
def expense(type, amount, date, description):
 status,data=a.request('POST','/expenses',dict(type=type,amount=amount,expenseDate=date,description=description,categoryId=cat,walletId=bank))
 assert status==201,(status,data)
 return data
expense('INCOME',1000,'2026-11-30','Prior income')
old=expense('EXPENSE',200,'2026-12-01','Rent')
expense('INCOME',300,'2026-12-02','Salary')
expense('EXPENSE',10,'2027-01-01','Future expense')
for source,dest,amount,date in [(bank,cash,50,'2026-12-01'),(cash,bank,20,'2026-12-03')]:
 assert a.request('POST','/wallet-transfers',dict(sourceWalletId=source,destinationWalletId=dest,amount=amount,transferDate=date,description='Cash movement',requestId=str(uuid.uuid4())))[0]==201
path='/wallets/'+str(bank)+'/statement'
period='?from=2026-12-01&to=2026-12-31'
status,s=a.request('GET',path+period);assert status==200,(status,s)
assert [float(s[k]) for k in ['openingBalance','moneyIn','moneyOut','closingBalance']]==[1100,320,250,1170],s
assert s['periodCount']==4 and len(s['entries'])==4
assert [float(e['balance']) for e in s['entries']]==[900,850,1150,1170]
assert [e['type'] for e in s['entries']]==['EXPENSE','TRANSFER_OUT','INCOME','TRANSFER_IN']
filtered=a.request('GET',path+period+'&type=INCOME&search=salary')[1]
assert len(filtered['entries'])==1 and float(filtered['entries'][0]['balance'])==1150
assert filtered['closingBalance']==s['closingBalance'] and filtered['periodCount']==4
assert a.request('GET',path+period+'&search=absent')[1]['entries']==[]
all_rows=a.request('GET',path)[1]
assert float(all_rows['openingBalance'])==100 and float(all_rows['closingBalance'])==1160
assert float(a.request('GET','/wallets/'+str(cash)+'/statement')[1]['closingBalance'])==30
assert float(a.request('GET',path+'?from=2027-02-01&to=2027-02-28')[1]['openingBalance'])==1160
assert b.request('GET',path)[0]==404
assert Client().request('GET',path)[0]==401
for query in ['?from=2026-12-31&to=2026-12-01','?from=1899-01-01','?to=2026-02-30','?type=OTHER','?search='+'x'*201]:
 assert a.request('GET',path+query)[0]==400,query
assert a.request('DELETE','/expenses/'+str(old['id']))[0]==204
changed=a.request('GET',path+period)[1]
assert float(changed['closingBalance'])==1370 and changed['periodCount']==3
print('PASS: running balances, period carry-forward, same-day ordering, transfers, filters, future dates, ownership, validation and live recalculation')
