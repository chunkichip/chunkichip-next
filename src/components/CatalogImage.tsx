'use client';

import { getImageProps } from 'next/image';
import type { ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'alt' | 'width' | 'height'> & {
  src: string; alt: string; sizes: string; width?: number; height?: number;
};

export default function CatalogImage({ src, alt, sizes, width = 800, height = 800, ...rest }: Props) {
  const isSquareImage = /^https:\/\/items-images-production\.s3\.us-west-2\.amazonaws\.com\/files\/[a-f\d]+\/original\.[a-z]+$/i.test(src);
  const { props } = getImageProps({ src, alt, sizes, width, height, unoptimized: !isSquareImage, ...rest });
  // A Square original remains available if the image optimizer cannot reach it.
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...props} onError={event => {
    if (!event.currentTarget.srcset) return;
    event.currentTarget.removeAttribute('srcset');
    event.currentTarget.src = src;
  }}/>;
}
