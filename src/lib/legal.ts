// PackRocket's Privacy Policy and Terms of Service, as provided by PackRocket. Shown in the app on
// the /legal/privacy and /legal/terms screens. Change the wording here, and bump the version, when
// the documents change; sign-ups record which version they agreed to.
export const LEGAL_VERSION = '2026-12-28';

// A block is a paragraph, or a list of bullet items. **bold** marks bold text.
export type Block = string | string[];
export type Doc = { title: string; intro: Block[]; sections: { heading: string; blocks: Block[] }[]; outro?: Block[] };

export const PRIVACY: Doc = {
  title: 'Privacy Policy',
  intro: [
    'At **PackRocket**, your privacy is our top priority. We are committed to protecting your personal information and ensuring transparency in how we collect, use, and safeguard your data. This policy applies to all information collected through our website, https://packrocket.co, and any other services or platforms we operate.',
  ],
  sections: [
    { heading: '1. Information We Collect', blocks: [
      'We collect personal information only when necessary to provide our services, such as requesting moving quotes, creating an account, or contacting support.',
      'This may include:',
      ['**Personal Information:** Name, phone number, email address, pickup/drop-off locations', '**Usage Data:** Pages visited, interactions, and activity on the platform', '**Device Information:** IP address, browser type, and device identifiers', '**Communication Data:** Messages or requests submitted through the platform'],
      'We collect information using lawful and transparent methods, with your knowledge and consent.',
    ] },
    // The source repeated Section 1 here. Only its own two sentences are kept (flagged for review).
    { heading: '2. How We Use Your Information', blocks: [
      'We use the information described above to provide and improve PackRocket services.',
      'Your data is only stored for as long as necessary to fulfill the service you requested.',
    ] },
    { heading: '3. Data Protection & Security', blocks: [
      'We take commercially reasonable and industry-standard measures to protect your data from:',
      ['Loss', 'Theft', 'Unauthorized access', 'Disclosure', 'Copying', 'Use', 'Modification'],
      'While we strive to safeguard your information, no electronic storage or transmission method is 100% secure. However, we continually update our practices to maintain the highest security standards possible.',
    ] },
    { heading: '4. Sharing of Information', blocks: [
      'We do **not** share or sell your personal information to third parties except:',
      ['When it is necessary to match you with moving companies', 'When legally required (such as responding to a court order)'],
      'We do not publicly disclose your personal information under any circumstances.',
    ] },
    { heading: '5. Cookies', blocks: [
      'PackRocket uses “cookies” to:',
      ['Understand how visitors interact with our website', 'Improve site performance', 'Deliver content tailored to your preferences'],
      'Cookies are small data files stored on your device each time you visit our site. For details about how we use cookies or how to disable them, please refer to our **Cookie Policy**.',
    ] },
    { heading: '6. Links to Third-Party Websites', blocks: [
      'Our website may contain links to external websites that we do not operate or control. Please be aware that:',
      ['We are not responsible for the content, privacy practices, or policies of these third-party sites', 'Visiting those websites is at your own discretion'],
      'We encourage you to review the privacy policies of any external sites you visit.',
    ] },
    { heading: '7. Your Choices & Rights', blocks: [
      'You have the right to:',
      ['Decline to provide personal information', 'Request access to your data', 'Request corrections or deletion of your data'],
      'However, declining certain information may limit our ability to provide some services (for example, quote matching).',
    ] },
    { heading: '8. Continued Use = Agreement', blocks: [
      'By using our website and services, you agree to the terms outlined in this Privacy Policy and consent to the collection and handling of your personal data as described.',
    ] },
    { heading: '9. How to Contact Us', blocks: [
      'If you have questions, concerns, or requests related to this Privacy Policy or your personal data, you can reach us anytime at:',
      'support@packrocket.co',
      'We’re here to help.',
    ] },
  ],
};

export const TERMS: Doc = {
  title: 'Terms of Service',
  intro: [
    'By accessing and using the website located at https://packrocket.co, you agree to be bound by these Terms of Service, all applicable laws and regulations, and you acknowledge responsibility for compliance with any local laws that may apply. If you do not agree with any part of these terms, you are prohibited from using or accessing this website.',
    'All content, materials, and services on this site are protected by applicable copyright, trademark, and intellectual property laws.',
  ],
  sections: [
    { heading: '1. Use License', blocks: [
      'Permission is granted to temporarily download one copy of the materials (information or software) on PackRocket’s website for **personal, non-commercial, and temporary viewing only**. This is the grant of a license, not a transfer of ownership. Under this license, you may **not**:',
      ['Modify or copy the materials', 'Use the materials for any commercial purpose or public display', 'Attempt to decompile or reverse engineer any software on the site', 'Remove copyright or proprietary notices', 'Transfer the materials to another person or mirror the materials on another server'],
      'This license will automatically terminate if you violate any of these restrictions and may be terminated by PackRocket at any time. Upon termination, you must destroy any downloaded materials in your possession whether in electronic or printed format.',
    ] },
    { heading: '2. Disclaimer', blocks: [
      'The materials and services on PackRocket’s website are provided on an **“as is” and “as available”** basis. PackRocket makes **no warranties**, expressed or implied, and hereby disclaims all other warranties including, without limitation:',
      ['Implied warranties of merchantability', 'Fitness for a particular purpose', 'Non-infringement of intellectual property'],
      'PackRocket does not guarantee the accuracy, reliability, or results that may be obtained from using the website or any services offered.',
    ] },
    { heading: '3. Limitation of Liability', blocks: [
      'In no event shall PackRocket, its owners, partners, employees, or affiliates be liable for any damages, including but not limited to:',
      ['Loss of data', 'Loss of profit', 'Business interruption'],
      'To the fullest extent permitted by applicable law, PackRocket shall not be liable for any damages arising out of or related to the use of, or inability to use, the platform or services provided by third-party movers, even if PackRocket has been advised of the possibility of such damages.',
      'This includes, without limitation, any direct, indirect, incidental, consequential, or punitive damages, including but not limited to loss of property, loss of profits, business interruption, or personal injury.',
      'Because some jurisdictions do not allow limitations on implied warranties or the exclusion or limitation of certain damages, some of the above limitations may not apply to you.',
    ] },
    { heading: '4. Accuracy of Materials', blocks: [
      'The materials appearing on PackRocket’s website may include technical, typographical, or photographic errors. PackRocket does not guarantee that any of the materials on its website are accurate, complete, or current. PackRocket may make changes to the materials at any time without notice but does not commit to updating them regularly.',
    ] },
    { heading: '5. Links to Third-Party Sites', blocks: [
      'PackRocket has not reviewed all of the sites linked to its website and is not responsible for the contents of any linked site. The inclusion of any link does not imply endorsement by PackRocket. Use of any such linked website is at the user’s own risk.',
    ] },
    { heading: '6. Platform Services & Marketplace Disclaimer', blocks: [
      'PackRocket is an online marketplace that connects users with independent moving service providers. PackRocket is not a moving company and does not perform or provide moving services.',
      'All services are provided directly by third-party movers. By using PackRocket, you acknowledge and agree that:',
      [
        '**Service Quality:** PackRocket does not guarantee the quality, safety, or performance of any services provided by movers listed on the platform.',
        '**Damages & Disputes:** PackRocket is not responsible for any damages, losses, delays, or disputes that may arise between users and movers. Any issues must be resolved directly with the selected moving company.',
        '**Pricing & Business Practices:** PackRocket does not guarantee the accuracy of pricing, estimates, availability, or business practices of any listed mover.',
        '**Verification Disclaimer:** PackRocket may review listings to ensure they are properly displayed on the platform; however, PackRocket does not independently verify the licensing, insurance coverage, credentials, or qualifications of movers. Users are responsible for evaluating and selecting a service provider that meets their needs.',
        '**Independent Contracts:** Any agreement for services is made directly between the user and the mover. PackRocket is not a party to any contract, transaction, or agreement between users and movers.',
      ],
      'Any agreement entered into between users and moving providers is strictly between those parties.',
    ] },
    { heading: '7. Fees & Payments', blocks: [
      'PackRocket is free to browse, and sending a moving request is free. By using PackRocket, you agree that:',
      [
        '**Connection Fee:** To message or call a mover about a request, you pay PackRocket a one-time service fee of **$1.49** for that request. The fee pays for PackRocket’s service of connecting you with that mover and opens in-app chat and calling between you.',
        '**What the Fee Is Not:** The connection fee is not a deposit, not a booking fee, and not part of the price of your move. Paying it does not hire the mover, reserve a date, or guarantee that the mover will accept or perform the job.',
        '**Hiring Is Separate:** Hiring a mover is a separate, free step. The price, payment terms, and any agreement for the move are set between you and the mover, and you pay the mover directly. PackRocket does not collect, hold, or process payments for moving services.',
        '**Payment Processing:** The connection fee is processed by a secure payment provider. PackRocket does not see or store your full card number.',
        '**Refunds:** Because chat and calling open as soon as you pay, the connection fee is generally not refundable. If you believe you were charged in error or charged twice, contact support@packrocket.co and we will review it.',
        '**Movers:** Joining PackRocket and receiving requests is free for movers. PackRocket does not charge movers subscriptions or take a share of what customers pay them.',
      ],
    ] },
    { heading: '8. Modifications to Terms', blocks: [
      'PackRocket may revise these Terms of Service at any time without notice. By continuing to use the website after any changes, you agree to be bound by the updated version of these terms.',
    ] },
    { heading: '9. Governing Law', blocks: [
      'These terms and conditions are governed by and interpreted in accordance with the laws of the **United States**, and you irrevocably consent to the exclusive jurisdiction of the courts within that jurisdiction.',
    ] },
  ],
};
