# Stealth Air client handoff

## Run or deploy

Serve this folder as a static site with index.html at the web root. Keep the JavaScript, stylesheet and images next to it. No build step is required.

## Route catalog and pricing

- Includes 12 European airports and six US airports. The airport catalog uses OurAirports data.
- The default search is London Heathrow to Paris Charles de Gaulle in Economy. To see the First Class reference itinerary, search New York JFK to Stockholm Arlanda and select First Class. Its fare is USD 2,879 per traveler, one way.
- Economy and Business are marked unavailable on New York JFK → Stockholm Arlanda, Boston → Stockholm Arlanda, and Miami → Paris Charles de Gaulle. The list is configured in routesWithoutEconomyOrBusiness. The New York results offer a direct switch to First Class.
- Flight results use local reference fares and departure times. This build has no external inventory link.

## Booking flow

Search → select itinerary → guest or sign in/sign up → travelers → bank transfer → status review → review complete. Checkout shows one availability notice. The bank fields are placeholders and review completion does not confirm receipt of funds or issue a ticket.

## Integration points

- Flight results come from itineraryOptions in app.js. Replace its local data with offers from an authorized inventory provider. Preserve offer IDs and expiry times and reprice the selected offer on the server before checkout.
- Checkout is rendered by showTransfer. Obtain the payable amount, currency, payment reference and verified recipient details from the server for the selected booking.
- Replace the local status changes with server-backed booking status. An acknowledgement from the traveler can mark the attempt as awaiting verification. Use a verified bank or provider event to confirm the incoming amount, currency and reference. Keep ticket issuance distinct from payment receipt.
- Replace browser-local sign-in and bookings with a real account and booking service before collecting customer information.
