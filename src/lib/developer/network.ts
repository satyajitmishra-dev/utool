// src/lib/developer/network.ts

export interface DnsRecordResult {
  type: string;
  records: any;
  ttl?: number;
  timeMs: number;
}

export interface IpLookupResult {
  ip: string;
  country: string;
  countryCode: string;
  region: string;
  city: string;
  zip: string;
  lat: number;
  lon: number;
  timezone: string;
  isp: string;
  org: string;
  as: string;
  hosting: boolean;
  vpn: boolean;
  proxy: boolean;
}

export async function lookupDns(domain: string, recordType: string = "A"): Promise<DnsRecordResult> {
  const start = Date.now();
  try {
    const response = await fetch(`/api/developer/dns?domain=${encodeURIComponent(domain)}&type=${encodeURIComponent(recordType)}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "DNS lookup request failed on server.");
    }
    
    const data = await response.json();
    return {
      type: recordType,
      records: data.records,
      ttl: data.ttl,
      timeMs: Date.now() - start
    };
  } catch (err: any) {
    throw new Error(err.message || "Failed to contact DNS lookup API. Check network connectivity.");
  }
}

export async function lookupIp(ipAddress: string): Promise<IpLookupResult> {
  try {
    const response = await fetch(`/api/developer/ip?ip=${encodeURIComponent(ipAddress)}`);
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "IP geolocation lookup request failed on server.");
    }
    
    return await response.json();
  } catch (err: any) {
    throw new Error(err.message || "Failed to contact IP lookup API. Check network connectivity.");
  }
}
