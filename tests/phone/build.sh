#!/bin/bash
# Builds the app for the phone tests, into the folder apks:
#   app   the app as it is, for the real site
#   test  only knows the pretend site of tests/standin.py, on the same machine
#   real  like test, but an old version that looks for updates on the real release page
#   old   like test, but an old version that looks for updates on the pretend one
#   new   the newer version it finds there
# This changes the code in place. Run it in a copy, not where you work.
set -e
cd "$(dirname "$0")/../.."
OUT=app/build/outputs/apk/release/app-release.apk
make() { GITHUB_RUN_NUMBER=$1 gradle --no-daemon assembleRelease; cp $OUT "apks/$2.apk"; }
mkdir -p apks
make 9999 app # newer than any release, so it does not ask for updates
[ "$1" = app ] && exit 0 # bash tests/phone/build.sh app: no more than that one

cd app/src/main
sed -i 's#uri.scheme == "http" \&\& uri.host#uri.scheme == "nope" \&\& uri.host#' java/app/bazaarshell/MainActivity.kt
sed -i -e 's#https://xmrbazaar\\\\\.com#http://localhost:8080#g' -e 's#https://xmrbazaar\.com#http://localhost:8080#g' -e 's#"xmrbazaar\.com"#"localhost"#g' java/app/bazaarshell/*.kt
sed -i 's#"https"#"http"#g' java/app/bazaarshell/MainActivity.kt java/app/bazaarshell/Alerts.kt
# The pretend site has no encryption, and secure cookies would never reach it.
sed -i 's#; secure"#"#' java/app/bazaarshell/MainActivity.kt
sed -i -e 's#usesCleartextTraffic="false"#usesCleartextTraffic="true"#' -e 's#android:scheme="https" android:host="xmrbazaar.com"#android:scheme="http" android:host="localhost"#' AndroidManifest.xml
# The app asks the trollbox with a connection of its own, which goes to the pretend one too.
sed -i -e 's#InetSocketAddress(HOST, 443)#InetSocketAddress(HOST, 8080)#' -e 's#val socket = (SSLSocketFactory.*#val socket = plain#' -e '/sslParameters/d' -e '/startHandshake/d' java/app/bazaarshell/TrollboxFeed.kt
grep -c 'InetSocketAddress(HOST, 8080)' java/app/bazaarshell/TrollboxFeed.kt
# A push only reaches a phone that signed up for the key it is sent with. The pretend site gets one of its own.
openssl ecparam -name prime256v1 -genkey -noout -out ../../../apks/push.pem
KEY=$(openssl ec -in ../../../apks/push.pem -pubout -outform DER 2>/dev/null | tail -c 65 | basenc --base64url -w0 | tr -d =)
sed -i "s#const val SITE_KEY = .*#const val SITE_KEY = \"$KEY\"#" java/app/bazaarshell/NativePush.kt
grep -c "$KEY" java/app/bazaarshell/NativePush.kt
cd ../../..
make 5 real
UPDATES=app/src/main/java/app/bazaarshell/Updates.kt
sed -i -e 's#const val ANSWER = .*#const val ANSWER = "http://localhost:8080/__latest"#' -e 's#const val FILE = .*#const val FILE = "http://localhost:8080/__apk"#' $UPDATES
grep -c 'localhost:8080/__' $UPDATES
make 5 old
make 9 new
cp apks/new.apk apks/test.apk
ls -la apks
