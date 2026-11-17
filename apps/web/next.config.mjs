const apiOrigin = new URL(process.env.FISCALGUARD_API_URL ?? "http://127.0.0.1:5245");

if (!["http:", "https:"].includes(apiOrigin.protocol) || apiOrigin.username || apiOrigin.password ||
    apiOrigin.pathname !== "/" || apiOrigin.search || apiOrigin.hash) {
  throw new Error("FISCALGUARD_API_URL deve ser uma origem HTTP ou HTTPS.");
}

const config = {
  poweredByHeader: false,
  experimental: {
    useTypeScriptCli: false,
    workerThreads: true,
  },
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${apiOrigin.origin}/api/v1/:path*` }];
  },
};

export default config;
