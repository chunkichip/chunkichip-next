import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import RequestForm from './RequestForm';
export const metadata:Metadata={title:'Special Order Request | CHUNKi',robots:{index:false,follow:false}};
export default function Page(){if(process.env.NEXT_PUBLIC_OPERATIONS_APP!=='true'||process.env.NEXT_PUBLIC_SPECIAL_ORDERS_INTAKE!=='true')notFound();return <RequestForm/>;}
