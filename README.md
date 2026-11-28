# Full-stack starter

React + TypeScript + Vite frontend, Tailwind CSS, and an Express + MongoDB backend.

## Run it in VS Code

Open this folder in VS Code and use two integrated terminal tabs. In PowerShell, use `npm.cmd` if the `npm` command is blocked by the script execution policy.

Frontend:

```powershell
npm.cmd run dev
```

Backend (in the `server` folder):

```powershell
cd server
npm.cmd run dev
```

The API health endpoint is `http://localhost:5000/api/health`. Vite proxies `/api` requests to the backend. MongoDB Community Server is installed locally and the backend reads its connection URL from `server/.env`.
