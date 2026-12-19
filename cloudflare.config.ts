import { defineConfig } from "cf/config";

// Cloudflare 배포 설정. 배포 명령: npx cf deploy ./public
export default defineConfig({
  worker: {
    name: "moa-board", // 무료 주소가 된다: moa-board.sifipeno.workers.dev
    compatibilityDate: "2026-12-01",
    domains: ["moa.scifi-peno.com"],
    workersDev: true, // 무료 주소도 계속 열리게 한다
  },
});
