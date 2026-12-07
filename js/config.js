/*
  Site configuration.
  Leave supabaseUrl / supabaseAnonKey empty to run in DEMO MODE
  (data is saved only in this browser). Fill them in to go live.
  See README.md for setup.
*/
window.SITE_CONFIG = {
  supabaseUrl: "https://shjqplhwomrrtxeawdcj.supabase.co",
  supabaseAnonKey: "sb_publishable_9OLRcyJLV7futUqmajcQQQ_U9sD73KN",  // public key, safe to ship
  photoBucket: "vehicle-photos",

  // Preset badges staff can tap on in the admin. They can also type their own.
  badgePresets: [
    "New Arrival", "One Owner", "Low Miles", "Clean Carfax", "Great Deal", "Price Drop",
    "Just Serviced", "AWD / 4x4", "3rd Row", "Cash Special", "Must See", "Fuel Saver"
  ],

  // Defaults. Everything here can be changed later from Admin > Settings.
  dealer: {
    name: "R.A.S. Auto Sales",
    phone: "412-207-7889",
    textPhone: "412-266-2242",          // cell for customer texts
    listingPhone: "412-266-2242",
    listingContact: "Esteban Bohorquez",
    street: "2225 Saw Mill Run Boulevard",
    city: "Pittsburgh",
    state: "PA",
    zip: "15210",
    salesHours: "Mon - Fri: 10:00 AM - 5:00 PM\nSat: 10:00 AM - 2:00 PM\nSun: Closed",
    serviceHours: "Mon - Fri: 9:00 AM - 5:00 PM\nSat - Sun: Closed",
    banner: "",
    facebook: "https://www.facebook.com/207135170031269",
    instagram: "https://www.instagram.com/rasautosales/",
    creditAppUrl: "https://www.accreditapp.com/ACCreditApp_spf.aspx?ACCFX=124602o17681",
    whyBuy:
      "Every vehicle in our inventory undergoes a multi-point inspection through our shop to ensure it's road-ready for you. We stand behind our cars with a 3-Month / 3,000-Mile Drivetrain Warranty included at no extra cost, and extended warranties are available when you finance. As a family-owned dealership, we've built our reputation on being a business the community can trust.",
    siteUrl: "https://rasauto51.com",
    carfaxPartner: "DVW_1",

    /* How many days a sold car keeps showing on the inventory grid, marked
       SOLD, before it drops off. 0 removes them the moment they are marked
       sold. Cars marked sold before this site started stamping a date are
       never shown, since there is no way to tell how old they are. */
    soldDays: 14,

    // Analytics and verification. Paste IDs in Admin > Settings; blank = off.
    ga4Id: "",              // G-XXXXXXXXXX
    gtmId: "",              // GTM-XXXXXXX
    metaPixelId: "",        // Meta (Facebook) pixel id
    gscVerify: "",          // Google Search Console verification code
    fbVerify: "",           // Facebook domain verification code
    pinterestVerify: ""     // Pinterest domain verification code
  }
};
