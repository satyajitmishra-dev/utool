// src/app/api/developer/dns/route.ts

import { NextRequest, NextResponse } from "next/server";
import dns from "dns";

const dnsPromises = dns.promises;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const domain = searchParams.get("domain");
  const recordType = (searchParams.get("type") || "A").toUpperCase();

  if (!domain) {
    return new NextResponse("Domain parameter is required.", { status: 400 });
  }

  try {
    let records: any = null;
    let ttl: number | undefined = undefined;

    switch (recordType) {
      case "A":
        const aRes = await dnsPromises.resolve4(domain, { ttl: true });
        records = aRes.map(r => r.address);
        ttl = aRes[0]?.ttl;
        break;
      case "AAAA":
        const aaaaRes = await dnsPromises.resolve6(domain, { ttl: true });
        records = aaaaRes.map(r => r.address);
        ttl = aaaaRes[0]?.ttl;
        break;
      case "MX":
        records = await dnsPromises.resolveMx(domain);
        break;
      case "TXT":
        records = await dnsPromises.resolveTxt(domain);
        break;
      case "NS":
        records = await dnsPromises.resolveNs(domain);
        break;
      case "CNAME":
        records = await dnsPromises.resolveCname(domain);
        break;
      case "SOA":
        records = await dnsPromises.resolveSoa(domain);
        break;
      case "SRV":
        records = await dnsPromises.resolveSrv(domain);
        break;
      case "CAA":
        records = await dnsPromises.resolveCaa(domain);
        break;
      case "PTR":
        // Reverse lookup
        records = await dnsPromises.reverse(domain);
        break;
      default:
        return new NextResponse(`Unsupported record type: ${recordType}`, { status: 400 });
    }

    return NextResponse.json({ records, ttl });
  } catch (err: any) {
    console.error(`DNS Query Error for ${domain} (${recordType}):`, err);
    // Graceful error mapping
    return NextResponse.json({
      records: [],
      error: err.code === "ENODATA" ? "No DNS records found for this query." : `DNS Resolution Error: ${err.message || err.code}`
    });
  }
}
