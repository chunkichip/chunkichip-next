import type { Metadata } from 'next';
import SpecialOrders from './SpecialOrders';
import { notFound } from 'next/navigation';
export const metadata: Metadata = {title:'Special Orders | CHUNKi Operations',robots:{index:false,follow:false}};
export default function Page(){if(process.env.NEXT_PUBLIC_OPERATIONS_APP!=='true'||process.env.NEXT_PUBLIC_SPECIAL_ORDERS_ENABLED!=='true')notFound();return <SpecialOrders/>;}
