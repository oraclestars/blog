import type { AppLang } from './i18n';

export type OsRuntimeId = 'windows' | 'linux' | 'termux' | 'macos';

export type DocStackCategory =
  | 'toolchain'
  | 'languages'
  | 'database'
  | 'server'
  | 'gitnet'
  | 'library'
  | 'reverse'
  | 'tui';

export interface DocInstallEntry {
  id: string;
  category: DocStackCategory;
  title: string;
  tags: string;
  summary: Record<AppLang, string>;
  commands: Record<OsRuntimeId, string>;
}

export const OS_RUNTIMES: Array<{
  id: OsRuntimeId;
  label: string;
  pkgMgr: string;
}> = [
  { id: 'linux', label: 'Linux', pkgMgr: 'apt / dnf / pacman' },
  { id: 'windows', label: 'Windows', pkgMgr: 'winget / PowerShell' },
  { id: 'termux', label: 'Termux', pkgMgr: 'pkg / Android' },
  { id: 'macos', label: 'macOS', pkgMgr: 'Homebrew / zsh' },
];

export const DOC_CATEGORIES: Array<{
  id: 'all' | DocStackCategory;
  label: Record<AppLang, string>;
}> = [
  {
    id: 'all',
    label: { id: 'Semua Stack', en: 'All Stacks', zh: '全部栈' },
  },
  {
    id: 'toolchain',
    label: { id: 'Toolchain & Build', en: 'Toolchain & Build', zh: '构建工具链' },
  },
  {
    id: 'languages',
    label: {
      id: 'PY · JS · PHP · C/C++ · .NET · Java',
      en: 'PY · JS · PHP · C/C++ · .NET · Java',
      zh: 'PY · JS · PHP · C/C++ · .NET · Java',
    },
  },
  {
    id: 'database',
    label: { id: 'Database', en: 'Database', zh: '数据库' },
  },
  {
    id: 'server',
    label: { id: 'Server & Container', en: 'Server & Container', zh: '服务器与容器' },
  },
  {
    id: 'gitnet',
    label: { id: 'Git · SSH · HTTPS', en: 'Git · SSH · HTTPS', zh: 'Git · SSH · HTTPS' },
  },
  {
    id: 'library',
    label: { id: 'Library & Core CLI', en: 'Library & Core CLI', zh: '核心库与 CLI' },
  },
  {
    id: 'reverse',
    label: { id: 'Reverse APK & EXE', en: 'Reverse APK & EXE', zh: '逆向 APK 与 EXE' },
  },
  {
    id: 'tui',
    label: { id: 'TUI Workspace', en: 'TUI Workspace', zh: 'TUI 终端套件' },
  },
];

export const DOC_INSTALL_ENTRIES: DocInstallEntry[] = [
  {
    id: 'toolchain-build',
    category: 'toolchain',
    title: 'Toolchain Build & Integrasi',
    tags: 'cmake ninja make pkg-config gradle android sdk build-tools msbuild',
    summary: {
      id: 'Kompilator lintas platform, build automation, pkg-config, Gradle & Android APK build/sign.',
      en: 'Cross-platform build systems, pkg-config, Gradle, and Android APK build/signing tools.',
      zh: '跨平台构建系统、pkg-config、Gradle 及 Android APK 编译签名工具链。',
    },
    commands: {
      linux: `sudo apt update && sudo apt install -y build-essential cmake ninja-build pkg-config autoconf automake libtool android-sdk-build-tools gradle`,
      windows: `winget install -e --id Kitware.CMake
winget install -e --id Ninja-build.Ninja
winget install -e --id Microsoft.VisualStudio.2022.BuildTools
winget install -e --id Google.AndroidStudio`,
      termux: `pkg update && pkg upgrade -y && pkg install -y clang make cmake ninja pkg-config autoconf automake libtool gradle aapt apksigner`,
      macos: `xcode-select --install
brew install cmake ninja pkg-config autoconf automake gradle android-commandlinetools`,
    },
  },
  {
    id: 'lang-python-js',
    category: 'languages',
    title: 'Python (PY) & JavaScript / TypeScript (JS)',
    tags: 'python pip venv uv nodejs npm pnpm bun tsx',
    summary: {
      id: 'Python 3 + venv/uv dan Node.js LTS + pnpm + tsx + Bun untuk skrip otomasi & web modern.',
      en: 'Python 3 + venv/uv and Node.js LTS + pnpm + tsx + Bun for scripting and full-stack JS/TS.',
      zh: 'Python 3 + venv/uv 与 Node.js LTS + pnpm + tsx + Bun 全栈开发运行环境。',
    },
    commands: {
      linux: `sudo apt install -y python3 python3-pip python3-venv nodejs npm
curl -LsSf https://astral.sh/uv/install.sh | sh
npm i -g pnpm tsx`,
      windows: `winget install -e --id Python.Python.3.12
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id astral-sh.uv
npm i -g pnpm tsx`,
      termux: `pkg install -y python python-pip nodejs-lts
pip install --upgrade pip virtualenv uv
npm i -g pnpm tsx`,
      macos: `brew install python node pnpm bun uv
npm i -g tsx`,
    },
  },
  {
    id: 'lang-php-java',
    category: 'languages',
    title: 'PHP & Java (OpenJDK + Maven)',
    tags: 'php composer php-fpm openjdk java maven gradle',
    summary: {
      id: 'PHP 8 CLI/FPM + Composer dan OpenJDK 21 LTS + Maven untuk backend web, CLI, dan Android/APK.',
      en: 'PHP 8 CLI/FPM + Composer and OpenJDK 21 LTS + Maven for backend services and Android tooling.',
      zh: 'PHP 8 CLI/FPM + Composer 与 OpenJDK 21 LTS + Maven 后端及安卓构建环境。',
    },
    commands: {
      linux: `sudo apt install -y php php-cli php-fpm php-curl php-mbstring php-xml composer openjdk-21-jdk maven`,
      windows: `winget install -e --id PHP.PHP
winget install -e --id Composer.Composer
winget install -e --id EclipseAdoptium.Temurin.21.JDK
winget install -e --id Apache.Maven`,
      termux: `pkg install -y php php-fpm composer openjdk-21 maven
php -v && java -version`,
      macos: `brew install php composer openjdk@21 maven
sudo ln -sfn /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-21.jdk`,
    },
  },
  {
    id: 'lang-c-cpp-dotnet',
    category: 'languages',
    title: 'C, C++ & .NET (C# SDK)',
    tags: 'c cpp gcc g++ clang gdb lldb dotnet csharp',
    summary: {
      id: 'Compiler C/C++ (GCC/Clang + GDB/LLDB) serta .NET SDK 8/9 LTS untuk aplikasi native & enterprise.',
      en: 'Native C/C++ compilers (GCC/Clang + GDB/LLDB) alongside .NET SDK LTS for cross-platform apps.',
      zh: 'GCC/Clang 原生 C/C++ 编译器与调试器，以及跨平台 .NET SDK LTS。',
    },
    commands: {
      linux: `sudo apt install -y gcc g++ clang lldb gdb valgrind dotnet-sdk-8.0
gcc --version && dotnet --info`,
      windows: `winget install -e --id LLVM.LLVM
winget install -e --id Microsoft.DotNet.SDK.8
winget install -e --id MSYS2.MSYS2`,
      termux: `pkg install -y clang lldb gdb binutils dotnet8.0
clang++ --version`,
      macos: `xcode-select --install
brew install llvm dotnet
export PATH="/opt/homebrew/opt/llvm/bin:$PATH"`,
    },
  },
  {
    id: 'database-stack',
    category: 'database',
    title: 'Database (PostgreSQL, MariaDB, SQLite, Redis)',
    tags: 'postgres psql mariadb mysql sqlite3 redis database',
    summary: {
      id: 'Paket mesin database relasional & cache lokal/server siap uji query dan integrasi aplikasi.',
      en: 'Relational SQL engines, embedded SQLite3, and Redis in-memory store for local or VPS deployments.',
      zh: 'PostgreSQL、MariaDB、SQLite3 与 Redis 数据库及本地高速缓存套件。',
    },
    commands: {
      linux: `sudo apt install -y postgresql postgresql-contrib mariadb-server sqlite3 redis-server
sudo systemctl enable --now postgresql redis-server`,
      windows: `winget install -e --id PostgreSQL.PostgreSQL
winget install -e --id MariaDB.Server
winget install -e --id SQLite.SQLite
winget install -e --id Redis.Redis`,
      termux: `pkg install -y postgresql mariadb sqlite redis
initdb $PREFIX/var/lib/postgresql && pg_ctl -D $PREFIX/var/lib/postgresql start`,
      macos: `brew install postgresql@16 mariadb sqlite redis
brew services start postgresql@16 && brew services start redis`,
    },
  },
  {
    id: 'server-container',
    category: 'server',
    title: 'Server, Reverse Proxy & Container (Nginx, Caddy, Docker, PM2)',
    tags: 'nginx caddy docker compose pm2 ufw server reverse proxy',
    summary: {
      id: 'Web server reverse proxy, orkestrasi container Docker Compose, dan process manager produksi.',
      en: 'Production reverse proxies, Docker container runtime + Compose, and Node process management.',
      zh: 'Nginx/Caddy 反向代理服务器、Docker 容器编排与 PM2 进程守护。',
    },
    commands: {
      linux: `sudo apt install -y nginx caddy docker.io docker-compose-v2 ufw
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full'
npm i -g pm2`,
      windows: `winget install -e --id Docker.DockerDesktop
winget install -e --id CaddyServer.Caddy
npm i -g pm2`,
      termux: `pkg install -y nginx caddy proot-distro
npm i -g pm2
nginx -t`,
      macos: `brew install nginx caddy colima docker docker-compose
npm i -g pm2 && colima start`,
    },
  },
  {
    id: 'git-ssh-https',
    category: 'gitnet',
    title: 'Git, SSH (Ed25519) & HTTPS / TLS (Certbot & mkcert)',
    tags: 'git ssh openssh ed25519 https ssl tls certbot mkcert openssl',
    summary: {
      id: 'Setup Git bersih, generate kunci SSH Ed25519 aman, serta sertifikat HTTPS Let’s Encrypt / mkcert lokal.',
      en: 'Clean Git defaults, Ed25519 SSH key auth, and HTTPS/TLS via Certbot or local mkcert.',
      zh: 'Git 基础配置、Ed25519 SSH 密钥认证以及 Certbot / mkcert HTTPS 证书部署。',
    },
    commands: {
      linux: `sudo apt install -y git openssh-client openssh-server openssl certbot python3-certbot-nginx mkcert
git config --global init.defaultBranch main
ssh-keygen -t ed25519 -C "dev@bsdblog.local" -f ~/.ssh/id_ed25519 -N ""
mkcert -install && mkcert localhost 127.0.0.1`,
      windows: `winget install -e --id Git.Git
winget install -e --id FiloSottile.mkcert
git config --global init.defaultBranch main
ssh-keygen -t ed25519 -C "dev@bsdblog.local"
mkcert -install && mkcert localhost 127.0.0.1`,
      termux: `pkg install -y git openssh openssl-tool
git config --global init.defaultBranch main
ssh-keygen -t ed25519 -C "termux@bsdblog.local" -f ~/.ssh/id_ed25519 -N ""
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 365 -subj "/CN=localhost"`,
      macos: `brew install git openssh openssl certbot mkcert
git config --global init.defaultBranch main
ssh-keygen -t ed25519 -C "mac@bsdblog.local"
mkcert -install && mkcert localhost 127.0.0.1`,
    },
  },
  {
    id: 'library-core-cli',
    category: 'library',
    title: 'Library Dev Headers & Core CLI Utilities',
    tags: 'libssl openssl zlib libsqlite3 libffi curl wget jq ripgrep unzip tar',
    summary: {
      id: 'Library C/SSL/compression wajib agar kompilasi native pip/cargo/node-gyp tidak gagal.',
      en: 'Essential C, OpenSSL, zlib, and SQLite headers plus curl/jq/ripgrep so native builds succeed.',
      zh: 'OpenSSL、zlib、SQLite3 编译头文件及 curl/jq/ripgrep 核心命令行库。',
    },
    commands: {
      linux: `sudo apt install -y libssl-dev zlib1g-dev libsqlite3-dev libffi-dev libbz2-dev libreadline-dev curl wget jq ripgrep unzip`,
      windows: `winget install -e --id cURL.cURL
winget install -e --id jqlang.jq
winget install -e --id BurntSushi.ripgrep.MSVC
winget install -e --id GnuWin32.Wget`,
      termux: `pkg install -y openssl libffi zlib sqlite curl wget jq ripgrep unzip tar`,
      macos: `brew install openssl@3 zlib sqlite libffi curl wget jq ripgrep`,
    },
  },
  {
    id: 'reverse-apk-exe',
    category: 'reverse',
    title: 'Reverse Engineering Lab (APK & EXE / PE / ELF)',
    tags: 'apktool jadx adb frida ghidra radare2 rizin binutils strings yara pefile',
    summary: {
      id: 'Alat inspeksi statis APK & biner EXE/ELF (hanya untuk aset milik sendiri, CTF, atau riset berizin).',
      en: 'Static inspection toolchain for APK and PE/EXE/ELF binaries (owned assets, CTFs, or authorized audits only).',
      zh: '面向自有资产、CTF 与授权审计的 APK 及 EXE/ELF 静态逆向分析套件。',
    },
    commands: {
      linux: `sudo apt install -y apktool adb binutils file yara radare2
pip install --user pefile frida-tools
# Download JADX & Ghidra releases from official GitHub in isolated VM`,
      windows: `winget install -e --id Google.PlatformTools
winget install -e --id NationalSecurityAgency.Ghidra
scoop install apktool jadx radare2
pip install pefile frida-tools`,
      termux: `pkg install -y aapt apksigner binutils file radare2 python
pip install pefile yara-python
# APK quick inspect: aapt dump badging app.apk && apksigner verify --print-certs app.apk`,
      macos: `brew install apktool jadx android-platform-tools radare2 ghidra binutils yara
pip3 install pefile frida-tools`,
    },
  },
  {
    id: 'tui-workspace',
    category: 'tui',
    title: 'TUI Power Workspace (tmux, Neovim, Lazygit, btop, fzf)',
    tags: 'tui tmux neovim nvim lazygit btop htop fzf bat yazi ncdu zoxide',
    summary: {
      id: 'Antarmuka terminal modern (TUI) tanpa GUI untuk SSH server, coding cepat, dan monitor sistem.',
      en: 'Modern keyboard-driven Terminal UI tools for SSH sessions, rapid editing, and live resource checks.',
      zh: '适用于远程 SSH 与高效终端开发的现代 TUI 工具集。',
    },
    commands: {
      linux: `sudo apt install -y tmux neovim btop htop fzf bat ncdu
# Lazygit binary or cargo/go install; symlink batcat -> bat on Debian/Ubuntu`,
      windows: `winget install -e --id Neovim.Neovim
winget install -e --id JesseDuffield.lazygit
winget install -e --id junegunn.fzf
winget install -e --id sharkdp.bat`,
      termux: `pkg install -y tmux neovim lazygit btop htop fzf bat ncdu zoxide`,
      macos: `brew install tmux neovim lazygit btop htop fzf bat yazi ncdu zoxide`,
    },
  },
];

export const ALL_IN_ONE_BOOTSTRAP: Record<OsRuntimeId, string> = {
  linux: `#!/usr/bin/env bash
set -euo pipefail
# BSDblog All-in-One Dev/Infra/Reverse/TUI Setup (Ubuntu/Debian)
sudo apt update && sudo apt install -y \\
  build-essential cmake ninja-build pkg-config git openssh-client openssl \\
  libssl-dev zlib1g-dev libsqlite3-dev libffi-dev curl wget jq ripgrep \\
  python3 python3-pip python3-venv nodejs npm php php-cli composer \\
  gcc g++ clang gdb openjdk-21-jdk maven gradle \\
  postgresql sqlite3 redis-server nginx certbot \\
  apktool adb binutils radare2 yara tmux neovim btop fzf bat
git config --global init.defaultBranch main
npm i -g pnpm tsx pm2`,
  windows: `# BSDblog All-in-One Setup (Windows 10/11 PowerShell Admin)
winget install -e --id Git.Git
winget install -e --id Kitware.CMake
winget install -e --id Ninja-build.Ninja
winget install -e --id Python.Python.3.12
winget install -e --id OpenJS.NodeJS.LTS
winget install -e --id PHP.PHP
winget install -e --id EclipseAdoptium.Temurin.21.JDK
winget install -e --id Microsoft.DotNet.SDK.8
winget install -e --id LLVM.LLVM
winget install -e --id PostgreSQL.PostgreSQL
winget install -e --id SQLite.SQLite
winget install -e --id Google.PlatformTools
winget install -e --id Neovim.Neovim
winget install -e --id JesseDuffield.lazygit
winget install -e --id junegunn.fzf
npm i -g pnpm tsx pm2`,
  termux: `#!/data/data/com.termux/files/usr/bin/bash
set -e
# BSDblog All-in-One Setup (Android Termux)
pkg update && pkg upgrade -y
pkg install -y \\
  clang make cmake ninja pkg-config git openssh openssl \\
  libffi zlib sqlite curl wget jq ripgrep \\
  python python-pip nodejs-lts php composer openjdk-21 maven gradle \\
  postgresql mariadb redis nginx aapt apksigner binutils radare2 \\
  tmux neovim lazygit btop fzf bat ncdu
pip install --upgrade pip pefile
npm i -g pnpm tsx pm2`,
  macos: `#!/usr/bin/env zsh
set -euo pipefail
# BSDblog All-in-One Setup (macOS Homebrew)
xcode-select --install || true
brew install \\
  cmake ninja pkg-config git openssh openssl mkcert certbot \\
  python node pnpm bun uv php composer openjdk@21 maven gradle llvm dotnet \\
  postgresql@16 mariadb sqlite redis nginx caddy \\
  apktool jadx android-platform-tools radare2 ghidra yara \\
  curl wget jq ripgrep tmux neovim lazygit btop fzf bat ncdu
npm i -g tsx pm2`,
};
