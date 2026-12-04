import type { Schema, Struct } from '@strapi/strapi';

export interface ArchiveMediaEntry extends Struct.ComponentSchema {
  collectionName: 'components_archive_media_entries';
  info: {
    description: 'An approved photograph, scan, audio recording, or video in an archive item';
    displayName: 'Archive media entry';
    icon: 'picture';
  };
  attributes: {
    alternativeText: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 300;
      }>;
    approximatePeriod: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 100;
      }>;
    caption: Schema.Attribute.Text & Schema.Attribute.Required;
    contributorCredit: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    media: Schema.Attribute.Media<'images' | 'files' | 'videos' | 'audios'> &
      Schema.Attribute.Required;
    permissionStatus: Schema.Attribute.Enumeration<
      ['pending', 'obtained', 'not-required']
    > &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'pending'>;
    recordedOn: Schema.Attribute.Date;
  };
}

export interface DocumentsFileVersion extends Struct.ComponentSchema {
  collectionName: 'components_documents_file_versions';
  info: {
    description: 'A dated version of a downloadable document';
    displayName: 'File version';
    icon: 'file';
  };
  attributes: {
    file: Schema.Attribute.Media<'files'> & Schema.Attribute.Required;
    fileSizeBytes: Schema.Attribute.BigInteger &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: '1';
        },
        string
      >;
    fileType: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 30;
      }>;
    isCurrent: Schema.Attribute.Boolean &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<false>;
    issuedOn: Schema.Attribute.Date & Schema.Attribute.Required;
    language: Schema.Attribute.Enumeration<
      ['English', 'Setswana', 'Bilingual', 'Other']
    > &
      Schema.Attribute.Required;
    versionLabel: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
  };
}

export interface MarketplaceOpeningPeriod extends Struct.ComponentSchema {
  collectionName: 'components_marketplace_opening_periods';
  info: {
    description: 'Opening times for one day or named period';
    displayName: 'Opening period';
    icon: 'clock';
  };
  attributes: {
    closed: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<false>;
    closesAt: Schema.Attribute.Time;
    day: Schema.Attribute.Enumeration<
      [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ]
    > &
      Schema.Attribute.Required;
    note: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    opensAt: Schema.Attribute.Time;
  };
}

export interface SharedContactRoute extends Struct.ComponentSchema {
  collectionName: 'components_shared_contact_routes';
  info: {
    description: 'A contact route that has been approved for public display';
    displayName: 'Contact route';
    icon: 'phone';
  };
  attributes: {
    contactName: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    email: Schema.Attribute.Email;
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    phone: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 40;
      }>;
    url: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 500;
      }>;
  };
}

export interface SharedCorrection extends Struct.ComponentSchema {
  collectionName: 'components_shared_corrections';
  info: {
    description: 'A visible correction kept on the original public page';
    displayName: 'Dated correction';
    icon: 'pencil';
  };
  attributes: {
    correctedOn: Schema.Attribute.DateTime & Schema.Attribute.Required;
    details: Schema.Attribute.Text & Schema.Attribute.Required;
    summary: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 180;
      }>;
  };
}

export interface SharedSeo extends Struct.ComponentSchema {
  collectionName: 'components_shared_seos';
  info: {
    description: '';
    displayName: 'Seo';
    icon: 'allergies';
    name: 'Seo';
  };
  attributes: {
    metaDescription: Schema.Attribute.Text & Schema.Attribute.Required;
    metaTitle: Schema.Attribute.String & Schema.Attribute.Required;
    shareImage: Schema.Attribute.Media<'images'>;
  };
}

export interface SharedSource extends Struct.ComponentSchema {
  collectionName: 'components_shared_sources';
  info: {
    description: 'Where information came from and when it was checked';
    displayName: 'Source';
    icon: 'link';
  };
  attributes: {
    checkedOn: Schema.Attribute.Date & Schema.Attribute.Required;
    label: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 160;
      }>;
    url: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 500;
      }>;
  };
}

export interface SharedTextItem extends Struct.ComponentSchema {
  collectionName: 'components_shared_text_items';
  info: {
    description: 'One item in a short editable list';
    displayName: 'Text item';
    icon: 'bulletList';
  };
  attributes: {
    value: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 240;
      }>;
  };
}

export interface SportsPlayer extends Struct.ComponentSchema {
  collectionName: 'components_sports_players';
  info: {
    description: 'A player in a published team roster';
    displayName: 'Player';
    icon: 'user';
  };
  attributes: {
    name: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 120;
      }>;
    position: Schema.Attribute.String &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 80;
      }>;
    slot: Schema.Attribute.Integer &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMax<
        {
          min: 1;
        },
        number
      >;
  };
}

export interface SportsTeamKit extends Struct.ComponentSchema {
  collectionName: 'components_sports_team_kits';
  info: {
    description: 'Team colours and kit pattern';
    displayName: 'Team kit';
    icon: 'shirt';
  };
  attributes: {
    coloursConfirmed: Schema.Attribute.Boolean &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<false>;
    pattern: Schema.Attribute.Enumeration<
      [
        'stripes',
        'hoops',
        'split',
        'sash',
        'chevron',
        'shoulders',
        'pinstripes',
        'side-panels',
        'solid',
      ]
    > &
      Schema.Attribute.Required;
    primaryColourHex: Schema.Attribute.String & Schema.Attribute.Required;
    primaryColourName: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    secondaryColourHex: Schema.Attribute.String & Schema.Attribute.Required;
    secondaryColourName: Schema.Attribute.String &
      Schema.Attribute.Required &
      Schema.Attribute.SetMinMaxLength<{
        maxLength: 60;
      }>;
    shortsColour: Schema.Attribute.Enumeration<['primary', 'secondary']> &
      Schema.Attribute.Required &
      Schema.Attribute.DefaultTo<'primary'>;
  };
}

declare module '@strapi/strapi' {
  export namespace Public {
    export interface ComponentSchemas {
      'archive.media-entry': ArchiveMediaEntry;
      'documents.file-version': DocumentsFileVersion;
      'marketplace.opening-period': MarketplaceOpeningPeriod;
      'shared.contact-route': SharedContactRoute;
      'shared.correction': SharedCorrection;
      'shared.seo': SharedSeo;
      'shared.source': SharedSource;
      'shared.text-item': SharedTextItem;
      'sports.player': SportsPlayer;
      'sports.team-kit': SportsTeamKit;
    }
  }
}
