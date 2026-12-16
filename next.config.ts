export default { ...(process.env.EASSD_PAGES === "1" ? { output: "export" } : {}), devIndicators: false, turbopack: { root: process.cwd() } };
