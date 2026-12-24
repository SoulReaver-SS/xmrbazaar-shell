"""Fetches the public pages that the tests need, once, as a guest: python tests/brave/pages.py

They stay on this machine in tests/brave/cache and are not part of the repository, because other people wrote them.
"""
import os,re,time,urllib.request
W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cache','pages'); os.makedirs(W,exist_ok=True)
def get(path): return urllib.request.urlopen(urllib.request.Request('https://xmrbazaar.com'+path,headers={'User-Agent':'Mozilla/5.0','Cookie':'dark_mode=dark'}),timeout=30).read().decode()
def keep(name,path):
    text=get(path); open(os.path.join(W,name),'w',encoding='utf8').write(text); print(name,len(text)); time.sleep(1.5); return text
search=keep('search.html','/search/')
keep('listing.html',re.search(r'/listing/\w+/',search)[0])
for name,path in (('home.html','/'),('user.html','/user/SoulReaver/'),('topic.html','/forum/topic/29/'),('forum.html','/forum/'),('section.html','/forum/discussion/'),('rss.xml','/rss')): keep(name,path)
