export const milfordDirections = 'https://www.google.com/maps/search/?api=1&query=Chunki+Chip+Cookies%2C+183+Elm+St+Unit+8%2C+Milford+NH+03055&query_place_id=ChIJqYTlQgXL44kRrKF__H_Au4E';

export function MilfordSchema() {
  const business = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    '@id': 'https://chunkichip.com/#milford',
    name: 'Chunki Chip Cookies',
    url: 'https://chunkichip.com/locations/milford',
    image: 'https://chunkichip.com/share/home',
    telephone: '+16035548571',
    hasMap: milfordDirections,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '183 Elm St, Unit 8',
      addressLocality: 'Milford',
      addressRegion: 'NH',
      postalCode: '03055',
      addressCountry: 'US',
    },
    geo: { '@type': 'GeoCoordinates', latitude: 42.8385772, longitude: -71.6650161 },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(business).replace(/</g, '\\u003c') }}/>;
}
