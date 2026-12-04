# Thabala Village CMS content model

Phase 2 replaces the Strapi blog starter with the structured content used by the
Thabala Village frontend.

## Single types

- **Site settings** controls the homepage hero, primary contact, featured archive
  item, and default SEO.
- **Village profile** stores verified About Thabala facts, introductory content,
  photography credit, source, and verification date.

## Collection types

- **Village leaders** stores grouped leadership profiles, responsibilities,
  areas served, official contact routes, sources, and verification dates.
- **Business categories** and **Businesses** power marketplace search and filters.
- **Government services** covers both local offices and external government
  portals, including the authority and last-checked date.
- **Download purposes** and **Documents or forms** provide stable detail records
  with repeatable, dated file versions and return instructions.
- **Village notices** supports meeting, wedding, death, and general notices,
  priority display, expiry, and dated corrections.
- **Village events** stores calendar dates, status, venue, organiser, source, and
  links to archive items.
- **Archive items** stores albums, oral recollections, scans, programmes, media
  credits, and publication permission.
- **Sports teams** stores team profiles, kits, rosters, imagery, and public
  contacts.
- **Correction requests** is a private editorial inbox for suggested corrections.

## Privacy and API access

Approval evidence, private contacts, and internal review notes use Strapi's
`private` schema flag and are excluded from normal API output. Public API
permissions are intentionally not granted in code. Configure only `find` and
`findOne` for the published public collections in Strapi's Public role, or use a
read-only API token from the server-side frontend. Do not grant public read
access to correction requests.

New Media Library files are stored in the private Neon `uploads2` bucket and
served through short-lived signed URLs. The older `uploads` bucket remains
public for media already stored there. Strapi's `private` field flag only hides
the field from normal API output; it does not revoke a signed URL someone has
already received. Keep the Upload plugin's file-list endpoints restricted to
trusted editors and avoid placing private files in the public bucket.

If public correction submission is enabled later, expose only `create`, add
rate limiting and bot protection, and keep `find`, `findOne`, `update`, and
`delete` disabled.

## Publishing conventions

- Use `Africa/Gaborone` when interpreting notice and event dates.
- Keep the record slug stable when replacing a file, postponing an event, or
  adding a correction.
- A download should have exactly one file version marked as current.
- Do not publish a business contact unless `contactApprovedForPublication` is
  true and the approval evidence has been checked.
- Wedding and death notices require exact-text approval and a second reviewer;
  image approval is required whenever an image is used.
- Archive entries must not be published while publication permission is pending.

