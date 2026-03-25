import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RentRoll — Free Property Management for Ohio Landlords',
  description: 'Track properties, tenants, rent payments, and generate reports. Free property management dashboard for Ohio landlords. No signup required.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-gray-100 antialiased">{children}<div style={{textAlign:"center",padding:"16px",fontSize:"12px"}}><a href="https://landlordsuite.vercel.app" style={{color:"#9ca3af",textDecoration:"none"}}>Part of <span style={{fontWeight:600,color:"#94a3b8"}}>LandlordSuite</span></a></div></body>
    </html>
  );
}
