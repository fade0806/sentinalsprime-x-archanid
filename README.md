# SentinalsPrime × Archanid

CTFd theme overlay. Clone it into your CTFd folder, then install.

```bash
cd /path/to/CTFd
git clone https://github.com/fade0806/sentinalsprime-x-archanid.git
chmod +x sentinalsprime-x-archanid/install.sh
./sentinalsprime-x-archanid/install.sh .
docker compose restart
```

Select `sentinalsprime` in Admin → Config → Theme.

The installer copies CTFd's `core` theme to `CTFd/themes/sentinalsprime`, overlays these files, and builds the CSS. Pass another path if this folder is not the CTFd root: `./sentinalsprime-x-archanid/install.sh /path/to/CTFd`.
