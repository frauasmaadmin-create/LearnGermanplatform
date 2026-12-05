import re, subprocess, os, json

for f in os.listdir('.'):
    if f.startswith('output_') and f.endswith('.html'):
        html = open(f, 'r').read()
        scripts = re.findall(r'<script[^>]*>(.*?)</script>', html, re.DOTALL)
        for i, s in enumerate(scripts):
            if s.strip():
                with open('temp.js', 'w') as out:
                    out.write(s)
                res = subprocess.run(['node', '--check', 'temp.js'], capture_output=True, text=True)
                if res.returncode != 0:
                    print(f"Error in {f}, script {i}: {res.stderr}")
