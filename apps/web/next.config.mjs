const config = {
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: "http://127.0.0.1:5138/api/v1/:path*",
      },
    ];
  },
  devIndicators: false,
  poweredByHeader: false,
};
export default config;
