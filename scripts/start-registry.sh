#!/bin/bash
set -euo pipefail

export no_proxy=localhost,127.0.0.1
export NO_PROXY=localhost,127.0.0.1

REGISTRY_PORT=4873
REGISTRY_URL="http://localhost:${REGISTRY_PORT}"
VERDACCIO_CONFIG="/tmp/verdaccio-config.yaml"
VERDACCIO_STORAGE="/tmp/verdaccio-storage"
VERDACCIO_LOG="/tmp/verdaccio.log"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${GREEN}ℹ${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠${NC} $1"; }

start_verdaccio() {
  if lsof -ti:${REGISTRY_PORT} > /dev/null 2>&1; then
    log_warn "Verdaccio already running on port ${REGISTRY_PORT}"
    print_usage
    return 0
  fi

  log_info "Starting Verdaccio..."
  mkdir -p "${VERDACCIO_STORAGE}"

  cat > "${VERDACCIO_CONFIG}" << 'EOF'
storage: /tmp/verdaccio-storage
uplinks:
  npmjs:
    url: https://registry.npmjs.org/
    cache: false
packages:
  '@*/*':
    access: $all
    publish: $all
    unpublish: $all
    proxy: npmjs
  '**':
    access: $all
    publish: $all
    unpublish: $all
    proxy: npmjs
log:
  type: stdout
  format: pretty
  level: warn
EOF

  verdaccio -c "${VERDACCIO_CONFIG}" > "${VERDACCIO_LOG}" 2>&1 &
  VERDACCIO_PID=$!
  sleep 2

  if ! curl -s "${REGISTRY_URL}" > /dev/null; then
    log_warn "Failed to start Verdaccio"
    cat "${VERDACCIO_LOG}"
    exit 1
  fi

  echo $VERDACCIO_PID > /tmp/verdaccio.pid
  log_info "Verdaccio running on ${BLUE}${REGISTRY_URL}${NC} (PID: ${VERDACCIO_PID})"
}

setup_auth() {
  # Try to login if user exists, otherwise create new user
  TOKEN=$(node -e "
    const http = require('http');

    function request(path, data) {
      return new Promise((resolve, reject) => {
        const req = http.request({
          hostname: 'localhost',
          port: ${REGISTRY_PORT},
          path: path,
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }
        }, (res) => {
          let body = '';
          res.on('data', (d) => body += d);
          res.on('end', () => {
            if (res.statusCode === 201 || res.statusCode === 200) {
              const json = JSON.parse(body);
              resolve(json.token);
            } else {
              resolve(null);
            }
          });
        });
        req.on('error', reject);
        req.write(data);
        req.end();
      });
    }

    (async () => {
      const createData = JSON.stringify({ name: 'testuser', password: 'testpass123' });
      let token = await request('/-/user/org.couchdb.user:testuser', createData);

      if (token) {
        console.log(token);
      }
    })().catch(() => process.exit(1));
  " 2>/dev/null)

  if [ -n "${TOKEN}" ]; then
    echo "//localhost:${REGISTRY_PORT}/:_authToken=${TOKEN}" > ~/.npmrc-localhost
    pnpm config set "//localhost:${REGISTRY_PORT}/:_authToken" "${TOKEN}"
    log_info "Auth configured: testuser / testpass123"
  else
    log_info "Using existing auth configuration"
  fi
}

print_usage() {
  cat << 'EOF'

${BLUE}Verdaccio Registry${NC}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Publish packages:
  pnpm publish --registry=http://localhost:4873 --no-git-checks

Install packages:
  npm install <package> --registry=http://localhost:4873
  pnpm install <package> --registry=http://localhost:4873

View web UI:
  open http://localhost:4873

Stop registry:
  kill $(cat /tmp/verdaccio.pid)

Reset registry (clear all packages):
  rm -rf /tmp/verdaccio-storage /tmp/htpasswd
  ./scripts/start-registry.sh

Or run: pnpm publish (with .npmrc set to localhost:4873)
EOF
}

start_verdaccio
setup_auth
print_usage
