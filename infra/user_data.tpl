#!/bin/bash
# Runs once, as root, the first time the EC2 server starts.
# Its output is saved to /var/log/cloud-init-output.log
# and also appears in EC2 -> Actions -> Monitor and troubleshoot -> Get system log.
set -euxo pipefail # stop at the first error and print every command

# 1. Install the tools the server needs
apt-get update -y
apt-get install -y git curl openssl nginx docker.io python3-venv

# 2. Install Node.js 26 (same major version as CI) to build Angular
NODE_FILE=$(curl -fsSL https://nodejs.org/dist/latest-v26.x/SHASUMS256.txt | grep 'linux-x64.tar.xz' | awk '{print $2}')
curl -fsSL https://nodejs.org/dist/latest-v26.x/$NODE_FILE | tar -xJ -C /usr/local --strip-components=1
node --version

# 3. Make the secrets on the server itself: the database password and the key
#    that signs staff logins. They never go through GitHub or Terraform, and
#    only root can read the file. set +x stops them being printed to the log.
set +x
DB_PWD=$(openssl rand -hex 16)
echo "DATABASE_URL=postgresql+psycopg://harbour:$DB_PWD@127.0.0.1:5432/harbour" > /etc/harbour-coffee.env
echo "JWT_SECRET=$(openssl rand -hex 32)" >> /etc/harbour-coffee.env
chmod 600 /etc/harbour-coffee.env
set -x

# 4. Run PostgreSQL in Docker, reachable only from inside this server (127.0.0.1)
systemctl enable --now docker
set +x # the command below contains the database password
docker run -d --name harbour-db --restart unless-stopped \
  -e POSTGRES_USER=harbour -e POSTGRES_PASSWORD=$DB_PWD -e POSTGRES_DB=harbour \
  -p 127.0.0.1:5432:5432 postgres:17
set -x
until docker exec harbour-db pg_isready -h 127.0.0.1 -U harbour; do sleep 2; done

# 5. Download the app code
git clone ${repo_url} /opt/harbour

# 6. Backend: virtual environment, packages, tables and the starting menu
cd /opt/harbour/backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
set -a; . /etc/harbour-coffee.env; set +a # load DATABASE_URL for the next commands
.venv/bin/python -m alembic upgrade head

# The starting menu, plus one staff login with a random password
# (made the same way as the database password in step 3).
# Read it with EC2 Instance Connect:  sudo cat /root/staff-login.txt
set +x
STAFF_PWD=$(openssl rand -hex 12)
STAFF_EMAIL=staff@harbour.ie STAFF_PASSWORD=$STAFF_PWD .venv/bin/python -m app.seed
echo "Email: staff@harbour.ie" > /root/staff-login.txt
echo "Password: $STAFF_PWD" >> /root/staff-login.txt
chmod 600 /root/staff-login.txt
set -x

# 7. Frontend: build Angular into plain HTML/JS/CSS files
cd /opt/harbour/frontend
npm ci
npm run build
chown -R ubuntu:ubuntu /opt/harbour

# 8. Run the API as a systemd service (restarts if it crashes or the server reboots)
cat > /etc/systemd/system/harbour-api.service <<'UNIT'
[Unit]
Description=Harbour Coffee FastAPI backend
After=network.target docker.service

[Service]
User=ubuntu
WorkingDirectory=/opt/harbour/backend
EnvironmentFile=/etc/harbour-coffee.env
ExecStart=/opt/harbour/backend/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
Restart=always

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now harbour-api

# 9. Nginx: serve the Angular files, and pass API calls on to FastAPI
cat > /etc/nginx/sites-available/harbour <<'SITE'
server {
    listen 80 default_server;
    root /opt/harbour/frontend/dist/frontend/browser;
    index index.html;

    # API calls (and FastAPI's /docs page) go to Uvicorn
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
    }
    location ~ ^/(docs|openapi.json) {
        proxy_pass http://127.0.0.1:8000;
    }

    # Everything else is the Angular app; unknown paths load index.html
    location / {
        try_files $uri $uri/ /index.html;
    }
}
SITE
ln -sf /etc/nginx/sites-available/harbour /etc/nginx/sites-enabled/harbour
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
echo "Harbour Coffee setup finished"