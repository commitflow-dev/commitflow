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
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log_info() { echo -e "${GREEN}ℹ${NC} $1"; }
log_warn() { echo -e "${YELLOW}⚠${NC} $1"; }
log_error() { echo -e "${RED}✗${NC} $1"; }

cleanup() {
  log_info "Stopping Verdaccio..."
  lsof -ti:${REGISTRY_PORT} | xargs kill -9 2>/dev/null || true
  # rm -rf "${VERDACCIO_STORAGE}"
  log_info "Cleaned up"
}

trap cleanup EXIT

start_verdaccio() {
  log_info "Starting Verdaccio..."
  lsof -ti:${REGISTRY_PORT} | xargs kill -9 2>/dev/null || true
  rm -rf "${VERDACCIO_STORAGE}"
  rm -f /tmp/htpasswd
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
  sleep 3

  if ! curl -s "${REGISTRY_URL}" > /dev/null; then
    log_error "Verdaccio failed to start"
    cat "${VERDACCIO_LOG}"
    exit 1
  fi
  log_info "Verdaccio running on ${REGISTRY_URL}"
}

create_user() {
  log_info "Setting up authentication..."

  # Try to create user, or login if already exists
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
      // Try to create user
      const createData = JSON.stringify({ name: 'testuser', password: 'testpass123' });
      let token = await request('/-/user/org.couchdb.user:testuser', createData);

      // If user exists, try to login
      if (!token) {
        const loginData = JSON.stringify({ name: 'testuser', password: 'testpass123' });
        token = await request('/-/npm/user/org.couchdb.user:testuser/login', loginData);
      }

      if (token) console.log(token);
    })().catch(() => process.exit(1));
  " 2>/dev/null)

  if [ -z "${TOKEN}" ]; then
    log_error "Failed to authenticate"
    exit 1
  fi

  echo "//localhost:${REGISTRY_PORT}/:_authToken=${TOKEN}" > ~/.npmrc-localhost
  pnpm config set "//localhost:${REGISTRY_PORT}/:_authToken" "${TOKEN}"
  log_info "Authentication configured"
}

publish_packages() {
  log_info "Publishing packages..."
  pnpm build

  cd packages/shared
  pnpm unpublish --registry="${REGISTRY_URL}" 2>/dev/null || true
  pnpm publish --registry="${REGISTRY_URL}" --no-git-checks --force > /dev/null
  log_info "✓ @commitflow/shared"

  cd ../react
  pnpm unpublish --registry="${REGISTRY_URL}" 2>/dev/null || true
  pnpm publish --registry="${REGISTRY_URL}" --no-git-checks --force > /dev/null
  log_info "✓ @commitflow/react"

  cd ../cli
  pnpm unpublish --registry="${REGISTRY_URL}" 2>/dev/null || true
  pnpm publish --registry="${REGISTRY_URL}" --no-git-checks --force > /dev/null
  log_info "✓ @commitflow/cli"

  cd - > /dev/null
}

test_npm_install() {
  log_info "Testing npm install..."
  rm -rf /tmp/test-npm-install
  mkdir -p /tmp/test-npm-install
  cd /tmp/test-npm-install

  if npm install @commitflow/cli --registry="${REGISTRY_URL}" > /dev/null 2>&1; then
    log_info "✓ npm install successful"
  else
    log_error "npm install failed"
    exit 1
  fi

  if ./node_modules/.bin/commitflow --help > /dev/null 2>&1; then
    log_info "✓ npm CLI works"
  else
    log_error "npm CLI failed"
    exit 1
  fi
}

test_pnpm_install() {
  log_info "Testing pnpm install..."
  rm -rf /tmp/test-pnpm-install
  mkdir -p /tmp/test-pnpm-install
  cd /tmp/test-pnpm-install

  if pnpm install @commitflow/cli --registry="${REGISTRY_URL}" > /dev/null 2>&1; then
    log_info "✓ pnpm install successful"
  else
    log_error "pnpm install failed"
    exit 1
  fi

  if ./node_modules/.bin/commitflow --help > /dev/null 2>&1; then
    log_info "✓ pnpm CLI works"
  else
    log_error "pnpm CLI failed"
    exit 1
  fi
}

main() {
  log_info "=== Registry Test Script ==="
  start_verdaccio
  create_user
  publish_packages
  test_npm_install
  test_pnpm_install
  log_info "=== All tests passed! ==="
}

main "$@"
