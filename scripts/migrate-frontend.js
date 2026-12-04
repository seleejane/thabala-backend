require('dotenv/config');

const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const mime = require('mime-types');

const frontend = path.resolve(__dirname, '../../../frontend/website');
const assetRoot = path.join(frontend, 'public');
const apply = process.argv.includes('--apply');
// The legacy examples are reviewable drafts, never public migration output.
const publishExamples = false;

const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  const resolved = request.startsWith('@/') ? path.join(frontend, request.slice(2)) : request;
  return originalResolve.call(this, resolved, parent, ...rest);
};
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true, target: ts.ScriptTarget.ES2024 },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
};
for (const extension of ['.jpg', '.jpeg', '.png', '.webp']) {
  require.extensions[extension] = (module, filename) => {
    module.exports = { src: `/${path.relative(assetRoot, filename).replace(/\\/g, '/')}` };
  };
}
const load = (name) => require(path.join(frontend, 'lib', `${name}.ts`));
const { villageSections } = load('site-content');
const { serviceCategories } = load('service-directory');
const { serviceProviders } = load('service-providers');
const { villageNotices } = load('village-notices');
const { villageChief, wardLeaders, villageLeadershipSource } = load('village-leadership');
const { governmentServices } = load('government-services');
const { botswanaHolidays } = load('botswana-holidays');
const { sportsTeamProfiles } = load('team-profiles');
const { aboutThabala } = load('about-thabala');

const blocks = (text) => [{ type: 'paragraph', children: [{ type: 'text', text }] }];
const items = (values) => values.map((value) => ({ value }));
const localDateTime = (date, time = '12:00') => `${date}T${time}:00.000+02:00`;
const imagePath = (value) => typeof value === 'string' ? value : value?.src;
const counts = {};

async function main() {
  if (!fs.existsSync(frontend)) throw new Error(`Frontend directory not found: ${frontend}`);
  if (!apply) {
    console.log('Dry run: no database or bucket writes. Pass --apply to import missing records.');
    console.log(JSON.stringify({
      sitePages: Object.keys(villageSections).length,
      businessCategories: serviceCategories.length,
      businesses: serviceProviders.length,
      notices: villageNotices.length,
      leaders: wardLeaders.length + 1,
      governmentServices: governmentServices.length + 2,
      holidays: botswanaHolidays.length,
      sportsTeams: sportsTeamProfiles.length,
      singles: 3,
      publishExamples,
    }, null, 2));
    return;
  }

  const { createStrapi, compileStrapi } = require('@strapi/strapi');
  const app = await createStrapi(await compileStrapi()).load();
  async function media(relativePath, alternativeText) {
    const relative = imagePath(relativePath);
    if (!relative) return null;
    const absolute = path.resolve(assetRoot, relative.replace(/^\//, ''));
    if (!absolute.startsWith(assetRoot + path.sep) || !fs.existsSync(absolute)) {
      throw new Error(`Missing frontend media: ${relative}`);
    }
    const name = `frontend-${relative.replace(/^\//, '').replace(/[\\/]/g, '-')}`;
    const existing = await app.db.query('plugin::upload.file').findOne({ where: { name } });
    if (existing) return existing.id;
    const [uploaded] = await app.plugin('upload').service('upload').upload({
      data: { fileInfo: { name, alternativeText: alternativeText || name } },
      files: { filepath: absolute, originalFilename: path.basename(absolute), mimetype: mime.lookup(absolute) || 'application/octet-stream', size: fs.statSync(absolute).size },
    });
    if (!uploaded) throw new Error(`Upload failed: ${relative}`);
    return uploaded.id;
  }
  async function create(uid, key, data, published = false) {
    const documents = app.documents(uid);
    const existing = await documents.findFirst({ filters: { [key]: data[key] }, status: 'draft' });
    if (existing) { counts[uid] = (counts[uid] || 0) + 1; return existing; }
    const entry = await documents.create({ data, status: 'draft' });
    if (published) await documents.publish({ documentId: entry.documentId });
    counts[uid] = (counts[uid] || 0) + 1;
    return entry;
  }
  async function single(uid, data, published = false) {
    const documents = app.documents(uid);
    const existing = await documents.findFirst({ status: 'draft' });
    if (existing) {
      if (uid === 'api::site-setting.site-setting' && !existing.primaryContact && data.primaryContact) {
        await documents.update({ documentId: existing.documentId, data: { primaryContact: data.primaryContact } });
        if (published) await documents.publish({ documentId: existing.documentId });
      }
      counts[uid] = 1;
      return existing;
    }
    const entry = await documents.create({ data, status: 'draft' });
    if (published) await documents.publish({ documentId: entry.documentId });
    counts[uid] = 1;
    return entry;
  }

  if (process.argv.includes('--contact-only') || process.argv.includes('--publish-portals')) {
    try {
      if (process.argv.includes('--contact-only')) {
        await single('api::site-setting.site-setting', {
          primaryContact: { label: 'Website contact', email: 'info@thabalavillage.com' },
        }, true);
      }
      if (process.argv.includes('--publish-portals')) {
        for (const [slug, destinationUrl] of [
          ['eservices', 'https://gov.bw/eservices'],
          ['1gov', 'https://www.1gov.gov.bw/'],
        ]) {
          const documents = app.documents('api::government-service.government-service');
          const entry = await documents.findFirst({ filters: { slug }, status: 'draft' });
          if (!entry) throw new Error(`Missing portal draft: ${slug}`);
          await documents.update({ documentId: entry.documentId, data: { destinationUrl, lastCheckedOn: '2026-12-04' } });
          await documents.publish({ documentId: entry.documentId });
        }
      }
    } finally {
      await app.destroy();
    }
    return;
  }

  try {
    const categories = new Map();
    for (const category of serviceCategories) {
      const entry = await create('api::business-category.business-category', 'slug', {
        name: category.title, slug: category.id, description: category.description,
        image: await media(category.image, category.imageAlt), imageAlternativeText: category.imageAlt,
        sortOrder: serviceCategories.indexOf(category),
      }, publishExamples);
      categories.set(category.id, entry.documentId);
    }
    for (const provider of serviceProviders) {
      await create('api::business.business', 'slug', {
        name: provider.name, slug: provider.id, summary: `Illustrative ${provider.category.toLowerCase()} listing.`,
        category: categories.get(provider.categoryId), services: items(provider.services),
        serviceAreas: items(['Thabala (example)']), listingStatus: 'unverified',
        contactApprovedForPublication: false,
        image: await media(provider.image, provider.imageAlt), imageAlternativeText: provider.imageAlt,
      }, publishExamples);
    }
    for (const notice of villageNotices) {
      await create('api::notice.notice', 'slug', {
        title: notice.title, slug: notice.id,
        category: { Meetings: 'meeting', Weddings: 'wedding', 'Death notices': 'death-notice' }[notice.category],
        summary: notice.summary, body: blocks(notice.description), issuingSource: notice.source,
        publicationDate: notice.publishedOn,
        startsAt: notice.eventDate ? localDateTime(notice.eventDate, notice.eventTime || '12:00') : null,
        venue: notice.venue, expiresAt: notice.expiresOn ? localDateTime(notice.expiresOn, '23:59') : null,
        priority: notice.id === 'community-meeting',
        image: await media(notice.image, notice.imageAlt), imageAlternativeText: notice.imageAlt,
      }, publishExamples);
    }
    const leaders = [villageChief, ...wardLeaders];
    for (const leader of leaders) {
      await create('api::village-leader.village-leader', 'slug', {
        name: leader.name, slug: leader.id, leadershipGroup: 'traditional',
        title: leader.id === villageChief.id ? 'Kgosi' : 'Ward leader',
        wardOrArea: leader.ward,
        responsibilities: blocks('Responsibilities pending local verification.'),
        biography: 'biography' in leader ? leader.biography.flatMap(blocks) : null,
        portrait: await media(leader.image, leader.imageAlt || `Portrait of ${leader.name}`),
        portraitAlternativeText: leader.imageAlt || `Portrait of ${leader.name}`,
        lastVerifiedOn: villageLeadershipSource.checkedOn,
        source: { label: 'Existing Thabala leadership gallery', url: villageLeadershipSource.url, checkedOn: villageLeadershipSource.checkedOn },
        sortOrder: leaders.indexOf(leader),
      });
    }
    for (const service of governmentServices) {
      await create('api::government-service.government-service', 'slug', {
        title: service.title, slug: service.id, serviceKind: 'local-office',
        description: service.description, responsibleAuthority: 'To be verified',
        image: await media(service.image, service.imageAlt), imageAlternativeText: service.imageAlt,
        lastCheckedOn: '2026-12-04', sortOrder: governmentServices.indexOf(service),
      });
    }
    for (const [slug, title, destinationUrl] of [
      ['eservices', 'Find an online government service', 'https://gov.bw/eservices'],
      ['1gov', 'Open 1Gov', 'https://www.1gov.gov.bw/'],
    ]) {
      await create('api::government-service.government-service', 'slug', {
        title, slug, serviceKind: 'external-portal', responsibleAuthority: 'Government of Botswana',
        description: 'Applications, sign-in and payments take place on the government portal.',
        destinationUrl, externalProcessNotice: 'You are leaving the village website for a government service.',
        lastCheckedOn: '2026-12-04', sortOrder: 100,
      }, true);
    }
    for (const holiday of botswanaHolidays) {
      await create('api::event.event', 'slug', {
        title: holiday.title, slug: holiday.id, description: blocks(holiday.description), category: holiday.category,
        startsAt: localDateTime(holiday.startDate, '00:00'), endsAt: localDateTime(holiday.endDate, '00:00'),
        allDay: holiday.allDay, eventStatus: holiday.status, venue: holiday.venue,
        holidayKind: holiday.holidayKind, source: { label: holiday.source.label, url: holiday.source.url, checkedOn: holiday.source.checkedOn },
      }, true);
    }
    for (const profile of sportsTeamProfiles) {
      const { team } = profile;
      await create('api::sports-team.sports-team', 'slug', {
        name: team.name, slug: team.id, sport: team.sport.toLowerCase(),
        namePendingConfirmation: Boolean(team.namePending), description: profile.description,
        kit: {
          primaryColourName: team.kit.primary.name, primaryColourHex: team.kit.primary.hex,
          secondaryColourName: team.kit.secondary.name, secondaryColourHex: team.kit.secondary.hex,
          pattern: team.kit.pattern, shortsColour: team.kit.shorts, coloursConfirmed: team.coloursSupplied,
        },
        groupImage: await media(profile.groupImage.src, profile.groupImage.alt),
        groupImageAlternativeText: profile.groupImage.alt,
        groupImageIsIllustrative: profile.groupImage.illustrative,
        players: profile.players.map((player) => ({ slot: player.slot, name: player.name, position: player.position })),
        rosterIsIllustrative: profile.rosterIsIllustrative,
      }, publishExamples);
    }
    for (const [pagePath, page] of Object.entries(villageSections)) {
      await create('api::site-page.site-page', 'path', {
        path: pagePath, label: page.label, heading: page.heading || page.label, description: page.description || page.label,
      }, true);
    }
    await single('api::site-setting.site-setting', {
      siteName: 'Thabala Village', siteDescription: 'Village information and local services.',
      heroHeading: 'Welcome to Thabala Village.', heroSupportingText: 'Find local services and discover village life.',
      heroImage: await media('/images/village-hero-placeholder.webp', 'Illustrative village landscape'),
      heroImageAlternativeText: 'Illustrative village landscape', heroImageCredit: 'AI-generated placeholder image',
      primaryContact: { label: 'Website contact', email: 'info@thabalavillage.com' },
      defaultSeo: { metaTitle: 'Thabala Village', metaDescription: 'Village information and local services.' },
    }, true);
    await single('api::village-profile.village-profile', {
      heading: 'About Thabala', introduction: blocks('Thabala Village, Central District, Botswana.'),
      district: aboutThabala.district, country: aboutThabala.country,
      distanceFromSeroweKm: aboutThabala.distanceFromSeroweKm,
      populationStatement: `Fewer than ${aboutThabala.populationBelow.toLocaleString('en-GB')} people`,
      livelihoods: items([aboutThabala.agriculture]), socialServices: items(aboutThabala.socialServices),
      photograph: await media(aboutThabala.photograph.image, aboutThabala.photograph.alt),
      photographAlternativeText: aboutThabala.photograph.alt,
      photographCredit: aboutThabala.photograph.source,
      lastVerifiedOn: '2026-12-04',
      source: { label: 'Stakeholder supplied village profile', checkedOn: '2026-12-04' },
    });
    await single('api::chatbot-knowledge.chatbot-knowledge', {
      markdown: fs.readFileSync(path.join(frontend, 'CHATBOT_KNOWLEDGE.md'), 'utf8'),
    }, publishExamples);
    console.log('Migration complete:', JSON.stringify(counts));
  } finally {
    await app.destroy();
  }
}

main().catch((error) => {
  console.error(`Migration failed: ${error.name || 'Error'}: ${error.message || 'Unknown error'}`);
  process.exitCode = 1;
});
