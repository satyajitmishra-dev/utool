// src/app/api/developer/ip/route.ts

import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  let ip = searchParams.get("ip");

  // Fallback to client request headers if no IP is provided
  if (!ip) {
    ip = req.headers.get("x-forwarded-for")?.split(",")[0] || 
         req.headers.get("x-real-ip") || 
         "8.8.8.8"; // Default fallback to a known IP for testing
  }

  // Sanitize local loopback IPs
  if (ip === "::1" || ip === "127.0.0.1" || ip.startsWith("localhost")) {
    ip = "8.8.8.8";
  }

  try {
    const geoResponse = await fetch(`http://ip-api.com/json/${ip}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,query`);
    if (!geoResponse.ok) {
      throw new Error("Failed to contact geolocation API provider.");
    }

    const data = await geoResponse.json();

    if (data.status === "fail") {
      throw new Error(data.message || "Query failed for target IP address.");
    }

    // Heuristics for VPN, hosting, and proxy detection
    const providerName = (data.org || data.isp || "").toLowerCase();
    
    const isHosting = /hosting|datacenter|data center|server|cloud|amazon|google|microsoft|digitalocean|linode|ovh|hetzner|m247|cloudflare/i.test(providerName);
    const isVpn = /vpn|nordvpn|expressvpn|surfshark|mullvad|proton|hide|tunnelbear|ipvanish|private internet|pia/i.test(providerName);
    const isProxy = isHosting && !isVpn; // Datacenters are often used as proxy nodes

    return NextResponse.json({
      ip: data.query,
      country: data.country,
      countryCode: data.countryCode,
      region: data.regionName,
      city: data.city,
      zip: data.zip,
      lat: data.lat,
      lon: data.lon,
      timezone: data.timezone,
      isp: data.isp,
      org: data.org,
      as: data.as,
      hosting: isHosting,
      vpn: isVpn,
      proxy: isProxy
    });
  } catch (err: any) {
    console.error("IP Geolocate Route Error:", err);
    return new NextResponse(err.message || "IP address geolocate lookup failed.", { status: 500 });
  }
}
