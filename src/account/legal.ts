/* The policy pages. In English only: a translation of a contract that nobody checked would be a second contract.
   Every sentence about what is stored or charged describes what the code does; change them together. */

/** From the Udyam registration. PayU looks for them on the site. */
export const SELLER = {
  name: 'Jepixo (proprietor: Joel Sanjay)',
  email: 'joelsanjay7@gmail.com',
  address: '1 Shree Hari Sadan, Shree Krushna Nagar, Lane 3, Pimple Gurav, Pune 411061, Maharashtra, India',
  city: 'Pune',
};
const UPDATED = '31 December 2026';

export type Doc = 'terms' | 'privacy' | 'refunds' | 'contact';
export const DOCS: Record<Doc, { title: string; parts: [string, string[]][] }> = {
  terms: { title: 'Terms of service', parts: [
    ['', [`Last updated ${UPDATED}. Jepixo Tools ("the service") is run by ${SELLER.name}, ${SELLER.address} ("we"). By using it you agree to these terms. If you do not agree, do not use it.`]],
    ['Who may use it', ['You must be 18 or older, or use it with the permission and supervision of a parent or guardian who accepts these terms for you.']],
    ['Free and paid', ['The single-purpose tools are free. The studios, cloud storage and sync need a paid plan or pass. What each plan includes and costs is shown on the account page at the time you buy.']],
    ['Paying', ['Prices are in Indian rupees and include any tax that applies. Payments are handled by PayU; we never receive your card, bank or UPI details.', 'Every plan and pass is a single payment for a fixed time: a day, 7 days, 30 days or 365 days. Nothing renews or is charged again by itself.', 'Buying the same plan again adds time. Moving to a higher plan carries the value of your remaining time into it. A lower plan cannot be bought while a higher one is running.']],
    ['Your account', ['Keep your sign-in secure. You are responsible for what happens through your account. One account is for one person; do not share or resell access.']],
    ['Your files', ['What you make and upload stays yours. You give us only the permission needed to store it, copy it between your devices and show it back to you.', 'You must have the right to every file you upload. Do not store or make anything unlawful, including material that infringes someone else\'s rights, sexual material involving children, or malware.', 'Keep your own copy of anything important. We work to keep your files safe but do not promise that they can never be lost.']],
    ['When a plan ends', ['You can still download and delete what is in your cloud storage, but not add to it, and the studios close. We keep those files for at least 90 days after the plan ends, and will write to your sign-in address before deleting them.']],
    ['Acceptable use', ['Do not try to get around the payment or access controls, reach another user\'s data, overload or probe the service, or copy or re-host the paid studios.']],
    ['Ending or suspending', ['You may stop using the service at any time and ask us to delete your account. We may suspend or close an account that breaks these terms or the law. If we close yours without such a reason, we refund the unused part of your plan.']],
    ['No warranty', ['The service is provided as it is and as it is available. To the extent the law allows, we give no warranty that it will be uninterrupted, free of errors or fit for a particular purpose. Check any result that matters, including calculations and converted files.']],
    ['Limit of liability', ['To the extent the law allows, we are not liable for lost profit, lost data or indirect loss, and our total liability to you is limited to what you paid us in the 12 months before the claim. Nothing here takes away rights that the law does not let us limit.']],
    ['Changes', ['We may change the service and these terms. A change that reduces what you already paid for takes effect only when your current plan ends. We note the date of the latest change at the top.']],
    ['Law', [`These terms are governed by the laws of India. Courts at ${SELLER.city} have jurisdiction. Write to ${SELLER.email} first; most problems can be settled that way.`]],
  ] },
  privacy: { title: 'Privacy policy', parts: [
    ['', [`Last updated ${UPDATED}. This says what ${SELLER.name} collects through Jepixo Tools, why, and what you can do about it.`]],
    ['Without signing in', ['The free tools work on your own device. Your files are not uploaded to us. Some are kept in your browser so that they are still there next time.', 'Some design features fetch fonts from Google Fonts, which tells Google your network address.']],
    ['When you sign in', ['Sign-in is handled by Google Firebase. We receive your email address, and with Google sign-in your name and profile picture.', 'With a paid plan, the files and folders in "Your files" and your studio projects are copied to our storage on Cloudflare so that they reach your other devices.']],
    ['When you pay', ['You give a mobile number, which is passed to PayU for the payment and remembered in your browser. PayU collects your payment details under its own policy. We keep a record of what you bought, the amount, the date, the result and PayU\'s reference.']],
    ['In your browser', ['We use browser storage for your settings, files and sign-in, and one cookie that lets a paid browser load the studios. It expires within a day. We use no advertising or tracking cookies and no analytics.']],
    ['Who can see your files', ['Other users cannot. Files are encrypted while travelling and while stored, but not end to end: we are technically able to access them. We do so only to fix a problem you report, to protect the service, or when the law requires it.']],
    ['Sharing', ['We do not sell your data. It is handled by Google (sign-in), Cloudflare (hosting and storage) and PayU (payments), and shared with authorities only when the law requires. These companies may process data outside India.']],
    ['How long', ['Files stay until you delete them, or as the terms say after a plan ends. Deleted files may remain for a short while before they are removed. Payment records are kept as long as tax and accounting law requires.']],
    ['Your rights', [`You may ask to see, correct or delete your data, withdraw consent, or name someone to act for you. Write to ${SELLER.email}. We answer within 30 days. If you are not satisfied, you may complain to the Data Protection Board of India.`]],
    ['Children', ['The service is not meant for people under 18 without the consent of a parent or guardian.']],
    ['Changes', ['We update this page when what we do changes, and date the change.']],
  ] },
  refunds: { title: 'Refunds and cancellation', parts: [
    ['', [`Last updated ${UPDATED}.`]],
    ['Monthly and yearly plans', ['Ask within 7 days of paying and we refund the full amount. The plan ends when we refund it. After 7 days there is no refund for unused time.']],
    ['Day and week passes', ['A pass is not refundable once a studio has been opened with it.']],
    ['Failed or double payments', ['If money left your account but the plan did not start, or you were charged twice, write to us and we refund the extra amount or start the plan.']],
    ['Cancelling', ['Nothing renews by itself, so there is nothing to cancel. A plan simply ends on its date.']],
    ['How to ask', [`Write to ${SELLER.email} from your sign-in address with the payment reference shown on your account page. Approved refunds go back the way you paid, usually within 5 to 7 working days.`]],
  ] },
  contact: { title: 'Contact us', parts: [
    ['', [`Jepixo Tools is run by ${SELLER.name}.`]],
    ['Email', [SELLER.email, 'We reply within 2 working days.']],
    ['Address', [SELLER.address]],
  ] },
};
