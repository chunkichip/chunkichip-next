import type {Metadata} from 'next';
import {withSocial} from '@/lib/social';
import OrderFlow from './OrderFlow';
export const metadata:Metadata=withSocial({title:'Order Cookies | Chunki Chip',description:'Choose pickup, curbside, local delivery with DoorDash, or nationwide cookie shipping.',alternates:{canonical:'/order'}},'order');
export default function OrderPage(){return <OrderFlow/>;}
