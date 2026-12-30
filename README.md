# HireDesk web

React 19, Vite, TypeScript, Redux Toolkit and shadcn/ui. The theme (navy, cream, neon, Anton and Condiment type,
video backdrop) lives in `src/index.css`. API types are in `src/lib/types.ts`; endpoints in `src/app/api.ts`.

```powershell
npm install
npm run dev     # http://localhost:5173, proxies /api to VITE_API_PROXY (default http://127.0.0.1:8010)
npm run lint
npm run build
```

See [../SETUP.md](../SETUP.md) for the full application.
