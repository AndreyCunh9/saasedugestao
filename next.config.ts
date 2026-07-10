import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Libera o carregamento dos assets de dev (/_next/*) quando a aplicação é
  // acessada por um túnel ngrok. Sem isso, o Next bloqueia os chunks por serem
  // cross-origin, o React não hidrata e o formulário de login cai no submit
  // HTML nativo (GET com as credenciais na URL) em vez de chamar o signIn.
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok.app", "*.ngrok.io"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.r2.dev" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
}

export default nextConfig
