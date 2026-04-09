import zipfile, os, urllib.request, json

print("Zipping files...")
with zipfile.ZipFile('site.zip', 'w', zipfile.ZIP_DEFLATED) as zipf:
    for root, dirs, files in os.walk('d:/ai/game'):
        if '.git' in dirs: dirs.remove('.git')
        for file in files:
            if file == 'site.zip' or file == 'upload.py': continue
            filepath = os.path.join(root, file)
            arcname = os.path.relpath(filepath, 'd:/ai/game')
            zipf.write(filepath, arcname)

print("Uploading to Netlify Drop API...")
with open('site.zip', 'rb') as f:
    req = urllib.request.Request('https://api.netlify.com/api/v1/sites', data=f.read(), headers={'Content-Type': 'application/zip'})
    try:
        res = urllib.request.urlopen(req)
        data = json.loads(res.read())
        print('\n🚀 SUCCESS! YOUR GAME IS LIVE AT:')
        print('🔗 ' + data['ssl_url'])
        print('\nAdmin details link: ' + data['admin_url'])
    except Exception as e:
        print("Failed to upload:", e)
        if hasattr(e, 'read'):
            print(e.read())
