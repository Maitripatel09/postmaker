import React from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Icon from '@react-native-vector-icons/ionicons';

// ============================================================
// APP SETTINGS
// ============================================================
const APP_NAME = 'Digital Content';
const COMPANY_NAME = 'Innovate IQ Technologies LLP';
const CONTACT_EMAIL = 'supports@innovateiqtechno.com';
const LAST_UPDATED = '2 December 2026';

// ============================================================
// COLORS
// ============================================================
const COLORS = {
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  backBg: '#F3F4F6',
  white: '#FFFFFF',
};

// ============================================================
// TYPES
// ============================================================
export type PolicyId = 'privacy' | 'terms' | 'refund';

type IconName = React.ComponentProps<typeof Icon>['name'];

interface PolicySection {
  heading: string;
  paragraphs: string[];
}

export interface Policy {
  id: PolicyId;
  title: string;
  shortTitle: string;
  description: string;
  icon: IconName;
  sections: PolicySection[];
}

// ============================================================
// POLICIES
// ============================================================
export const POLICIES: Policy[] = [
  {
    id: 'privacy',
    title: 'Privacy Policy',
    shortTitle: 'Privacy',
    description: 'How we collect, use and protect your information',
    icon: 'shield-checkmark-outline',
    sections: [
      {
        heading: '1. Definitions',
        paragraphs: [
          `We, Us, Our: Refers to ${APP_NAME}, developed and operated by ${COMPANY_NAME}.`,
          'You, Your, Yourself: Refers to the registered user of the Digital Content mobile application.',
          'Platform / Application: The Digital Content mobile application available on Android, which provides festival post creation, business branding templates, and digital content design tools.',
          'User: Any person who has registered an account on the Digital Content platform.',
        ],
      },
      {
        heading: '2. Information We Collect',
        paragraphs: [
          'Information You Provide Directly: When you register or use Digital Content, you may provide your full name, email address, 6-digit numeric password, business name, business category, business logo, business contact details, and OTP (One-Time Password) information used during password reset.',
          'Information Collected Automatically: When you use the application, we may collect device information such as device model, operating system version and Android API level; app usage data such as templates viewed, downloaded or saved; IP address used to infer approximate location; download counts and subscription activity; crash logs and error reports; and FCM (Firebase Cloud Messaging) device token used for festival notifications.',
          'Information from Third-Party Services: Digital Content uses Firebase (Google) for push notifications and authentication support, Razorpay for subscription payment processing, Cloudinary for image hosting and delivery, and MongoDB Atlas for storing profile and subscription data. These providers may process information as required to provide their services.',
        ],
      },
      {
        heading: '3. How We Use Your Information',
        paragraphs: [
          '1. To create and manage your Digital Content account.',
          '2. To display your business name and logo on downloaded posts.',
          '3. To send festival reminders and upcoming event notifications when notification permission is granted.',
          '4. To process and verify subscription payments through Razorpay.',
          '5. To track free download counts and subscription download limits.',
          '6. To personalise your template feed based on upcoming festivals in the Indian calendar.',
          '7. To improve app performance, fix bugs and add new features.',
          '8. To send important account-related communications, including password reset OTPs by email.',
        ],
      },
      {
        heading: '4. Notifications',
        paragraphs: [
          'If you grant notification permission, Digital Content may send daily festival reminders on the day before an upcoming Indian festival or national holiday, subscription status updates and expiry reminders, and important account-related notifications.',
          'You may disable notifications at any time from your device settings by opening Settings → Apps → Digital Content → Notifications. The availability of this setting may vary by Android version and device.',
        ],
      },
      {
        heading: '5. Subscription and Payments',
        paragraphs: [
          'Digital Content offers paid subscription options. Available membership durations may include 1 month, 3 months, 6 months and 1 year. The applicable price, download allowance, validity and other plan details will be displayed in the application before you complete your purchase.',
          'All subscription payments are processed through Razorpay. We do not store your payment card details, UPI ID or bank information on our servers.',
          'After successful payment verification, your subscription status is activated in our database, your applicable download allowance is updated, and the payment ID may be recorded for reference and customer support.',
        ],
      },
      {
        heading: '6. Template Downloads and Business Content',
        paragraphs: [
          'When you download a post or template through Digital Content, your business name, logo and contact details may be embedded in the design. Download activity may be recorded to apply the limits of your free or paid plan. Watermarks may be applied to free-plan downloads.',
        ],
      },
      {
        heading: '7. Data Storage and Security',
        paragraphs: [
          'Your data is stored using MongoDB Atlas cloud database services. We use security measures that may include bcrypt password hashing, JWT (JSON Web Token) session authentication, HTTPS for API communications, token expiry and automatic logout on unauthorised access.',
          'We take reasonable steps to protect your information. However, no method of internet transmission or electronic storage is completely secure, and we cannot guarantee absolute security.',
        ],
      },
      {
        heading: '8. Data Sharing',
        paragraphs: [
          'We do not sell your personal information. We share information only as reasonably necessary to provide and operate the application, including with Razorpay for payment processing, Firebase (Google) for push notification delivery, Cloudinary for image delivery, and MongoDB Atlas for data storage.',
          'We may also disclose information to law enforcement or regulatory authorities when required by applicable law or a valid legal process.',
        ],
      },
      {
        heading: '9. User Rights',
        paragraphs: [
          '1. You may request access to the personal information we hold about you.',
          '2. You may update your profile name and email through the Profile screen, where those options are available.',
          '3. You may request permanent account deletion through Profile → Delete Account, if this feature is available in the application. Deletion will be handled in accordance with applicable legal and operational requirements.',
          `4. You may opt out of push notifications through your device settings.`,
          `5. You may request information or a data export by contacting ${CONTACT_EMAIL}.`,
        ],
      },
      {
        heading: '10. Children’s Privacy',
        paragraphs: [
          'Digital Content is not intended for children under the age of 13. We do not knowingly collect personal information from children under 13. If you believe a child has provided personal information through the application, please contact us so that we can review the matter.',
        ],
      },
      {
        heading: '11. Links to Third-Party Services',
        paragraphs: [
          'The application may contain links to external websites or services, including WhatsApp and payment gateways. Those services are not controlled by us, and we are not responsible for their privacy practices. We encourage you to review the privacy policies of the relevant third-party services.',
        ],
      },
      {
        heading: '12. Changes to This Policy',
        paragraphs: [
          'We may update this Privacy Policy from time to time. Changes will be posted within the application and, where applicable, on our website. The updated policy will take effect when posted. Continued use of the application after an update means you acknowledge the revised policy.',
        ],
      },
      {
        heading: '13. Contact Us',
        paragraphs: [
          `For privacy-related questions, requests or concerns, contact ${COMPANY_NAME} at ${CONTACT_EMAIL}.`,
          `Application: ${APP_NAME}.`,
        ],
      },
    ],
  },

  {
    id: 'terms',
    title: 'Terms and Conditions',
    shortTitle: 'Terms',
    description: 'Terms governing your access to and use of Digital Content',
    icon: 'document-text-outline',
    sections: [
      {
        heading: '1. Introduction and Acceptance',
        paragraphs: [
          `Please read these Terms and Conditions carefully before downloading, installing, registering for or using ${APP_NAME}. The application is developed and operated by ${COMPANY_NAME}.`,
          'By registering an account, downloading the application or using any feature of Digital Content, you agree to be bound by these Terms and Conditions. If you do not agree, do not use the application.',
        ],
      },
      {
        heading: '2. Licence Grant',
        paragraphs: [
          ` ${APP_NAME}, developed and operated by ${COMPANY_NAME}, grants you a revocable, non-exclusive, non-transferable and limited licence to download and install the application on your personal Android device, and to create, customise and download festival posts and business branding content for personal or small-business promotional purposes, subject to these Terms.`,
          'This licence does not permit you to copy, modify or distribute the application or its content; reverse engineer, decompile or disassemble any part of the application; resell or redistribute templates; or share your account credentials with other individuals or businesses.',
        ],
      },
      {
        heading: '3. Account Registration and Security',
        paragraphs: [
          '1. You must register using a valid email address and the required 6-digit numeric password.',
          '2. You must provide accurate business information when setting up your Business Profile.',
          '3. You are responsible for keeping your account credentials confidential and for all activity carried out through your account.',
          `4. If you suspect unauthorised access to your account, notify us promptly at ${CONTACT_EMAIL}.`,
        ],
      },
      {
        heading: '4. Template Download Rules',
        paragraphs: [
          'Permitted use: You may download posts that include your registered business name, business logo and contact details, subject to the download allowance of your plan. You may share downloaded posts on social media, WhatsApp and other digital platforms for personal or business promotional purposes.',
          'Prohibited use: You must not download plain templates without the required business details or branding, remove or bypass the business-detail requirement, use downloaded templates to create competing products or services, or share, sell or redistribute downloaded templates to third parties.',
          'Enforcement: If you violate these download rules, your account may be suspended immediately, including without prior warning where appropriate. If an account is suspended because of a policy violation, a refund may be refused to the extent permitted by applicable law. Repeated violations may result in permanent account termination.',
        ],
      },
      {
        heading: '5. Subscription Plans and Membership',
        paragraphs: [
          'Digital Content provides a free starter option and paid membership options. Membership duration, price, download allowance and any applicable restrictions will be shown in the application before payment. The available options may be updated from time to time.',
          'Free Starter: Lifetime access to the free starter allowance of 3 template downloads, subject to the features and restrictions displayed in the application.',
          '1 Month Membership: Valid for 30 days. The plan allowance shown in the application at the time of purchase applies.',
          '3 Month Membership: Valid for 90 days. The plan allowance shown in the application at the time of purchase applies.',
          '6 Month Membership: Valid for 180 days. The plan allowance shown in the application at the time of purchase applies.',
          '1 Year Membership: Valid for 365 days. The download allowance and any applicable fair-use or service restrictions shown in the application at the time of purchase apply.',
          'Subscription payments are processed through Razorpay. A membership is activated after successful payment verification. Your membership is linked to your registered account and is non-transferable.',
          'Unused downloads do not carry over between subscription periods unless the application expressly states otherwise. Download limits and renewal or reset behaviour are as displayed in the application for the selected plan. Digital Content may change plan pricing, features or limits with prior notice where reasonably practicable.',
          'The subscription information above is provided in descriptive paragraphs for clarity. The final price, validity and download allowance displayed on the in-app purchase screen before payment will apply to your transaction.',
        ],
      },
      {
        heading: '6. Business Content and Intellectual Property',
        paragraphs: [
          'Templates and designs provided by Digital Content are licensed for personal and business promotional use only, subject to these Terms.',
          'You retain ownership of your business logo, business name and contact information that you upload. By uploading a logo or other material, you confirm that you own it or have permission to use it.',
          ` ${COMPANY_NAME} or its licensors retain ownership of the template designs, backgrounds, sticker graphics, application content and other intellectual property provided through Digital Content. You must not claim ownership of Digital Content template designs as your original work.`,
        ],
      },
      {
        heading: '7. Prohibited Conduct',
        paragraphs: [
          'You agree not to use Digital Content to create or distribute defamatory, obscene, hateful or illegal content; impersonate any person, business or organisation; spam or mass-distribute promotional content in violation of third-party platform rules; attempt unauthorised access to the application or its servers; use automated bots, scripts or tools to scrape application content; or interfere with the proper functioning of the application or its servers.',
        ],
      },
      {
        heading: '8. Push Notifications',
        paragraphs: [
          'If you grant notification permission, you may receive festival reminders for upcoming Indian festivals and national holidays, subscription expiry alerts and important account communications. You may withdraw notification permission at any time through your device settings.',
        ],
      },
      {
        heading: '9. Disclaimer of Warranties',
        paragraphs: [
          'Digital Content is provided on an “as is” and “as available” basis. To the extent permitted by law, we do not warrant that the application will be uninterrupted, error-free or completely secure; that templates will meet every specific business requirement; or that festival dates displayed will be accurate for every region of India.',
          'We are not responsible for loss of business, reputation or revenue resulting from the use of, or inability to use, the application, except where liability cannot lawfully be excluded.',
        ],
      },
      {
        heading: '10. Limitation of Liability',
        paragraphs: [
          `To the maximum extent permitted by applicable law, ${COMPANY_NAME} will not be liable for indirect, incidental or consequential damages arising from use of Digital Content; loss of data, downloaded content or business information; damages resulting from account suspension due to policy violations; or technical issues caused by third-party services such as Razorpay, Firebase or Cloudinary.`,
        ],
      },
      {
        heading: '11. Suspension and Termination',
        paragraphs: [
          'We may suspend or terminate access to your account if you violate these Terms, engage in fraudulent payment activity, or attempt to abuse or exploit an application feature. Where appropriate and permitted by law, we may take action without prior notice.',
          'Upon termination, your licence to use the application ends. Any handling of an active subscription or refund following termination will be subject to the Refund Policy and applicable law.',
        ],
      },
      {
        heading: '12. Governing Law and Jurisdiction',
        paragraphs: [
          'These Terms and Conditions are governed by the laws of India. Subject to applicable law, disputes arising from the use of Digital Content shall be subject to the jurisdiction of the competent courts in Gujarat, India.',
        ],
      },
      {
        heading: '13. Changes to These Terms',
        paragraphs: [
          'We may modify these Terms and Conditions from time to time. Updated terms will be posted within the application. Continued use of the application after the revised terms take effect constitutes acceptance of the updated Terms, to the extent permitted by law.',
        ],
      },
      {
        heading: '14. Contact Us',
        paragraphs: [
          `For questions regarding these Terms and Conditions, contact ${COMPANY_NAME} at ${CONTACT_EMAIL}.`,
          `Application: ${APP_NAME}.`,
        ],
      },
    ],
  },

  {
    id: 'refund',
    title: 'Refund Policy',
    shortTitle: 'Refund',
    description: 'Refund and cancellation policy',
    icon: 'card-outline',
    sections: [
      {
        heading: '1. Refund and Cancellation',
        paragraphs: [
          'If you are not satisfied with the quality of the services provided by the application, you may contact customer support within 7 days of purchasing a subscription and explain the reason for your dissatisfaction.',
          'If, after review, your issue is found to be genuine, your refund request may be considered for approval. If the issue is not found to be eligible, your complaint will still be reviewed and an appropriate response may be provided.',
          'Approved refunds will generally be processed within 5–7 working days. The time taken for the amount to appear in your account may also depend on the payment provider or bank.',
          'Refund eligibility is subject to applicable law, the circumstances of the request, and whether the subscription or service has been used. No term in this policy limits any consumer rights that cannot legally be excluded.',
        ],
      },
      {
        heading: '2. Policy Violations',
        paragraphs: [
          'If an account is suspended or terminated because the user has violated the Terms and Conditions, including prohibited plain-template downloads, bypassing business-detail requirements or unauthorised redistribution, a refund may be refused to the extent permitted by applicable law.',
        ],
      },
      {
        heading: '3. No Waiver',
        paragraphs: [
          'The rights and remedies available under this Policy are cumulative and are not exclusive of rights or remedies provided by law. A delay or failure to exercise a right does not constitute a waiver of that right.',
        ],
      },
      {
        heading: '4. Changes to This Policy',
        paragraphs: [
          'We may update this Refund Policy from time to time. Changes will be posted within the application and will take effect when posted, subject to applicable law.',
        ],
      },
      {
        heading: '5. Contact Us',
        paragraphs: [
          `For refund or cancellation questions, contact ${COMPANY_NAME} at ${CONTACT_EMAIL}. Please include your registered email address and payment reference so that support can review your request.`,
        ],
      },
    ],
  },
];

// ============================================================
// POLICY SCREEN PROPS
// ============================================================
export interface PolicyScreenProps {
  initialPolicy: PolicyId;
  onBack?: () => void;
}

// ============================================================
// POLICY SCREEN COMPONENT
// ============================================================
export default function PolicyScreen({
  initialPolicy,
  onBack,
}: PolicyScreenProps) {
  const handleBack = React.useCallback(() => {
    onBack?.();
  }, [onBack]);

  const policy =
    POLICIES.find(item => item.id === initialPolicy) ?? POLICIES[0];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <Pressable
          onPress={handleBack}
          style={styles.backBtn}
          hitSlop={15}
          android_ripple={{
            color: '#DDD6FE',
            borderless: false,
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back to Profile"
        >
          <Icon name="chevron-back" size={24} color={COLORS.text} />
        </Pressable>

        <Text style={styles.headerTitle}>{policy.shortTitle}</Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{policy.title}</Text>

        <Text style={styles.updated}>Last updated: {LAST_UPDATED}</Text>

        {policy.sections.map((section, sectionIndex) => (
          <View
            key={`${section.heading}-${sectionIndex}`}
            style={styles.section}
          >
            <Text style={styles.heading}>{section.heading}</Text>

            {section.paragraphs.map((paragraph, paragraphIndex) => (
              <Text
                key={`${section.heading}-${paragraphIndex}`}
                style={styles.paragraph}
              >
                {paragraph}
              </Text>
            ))}
          </View>
        ))}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ============================================================
// STYLES
// ============================================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.white,
    zIndex: 1,
    elevation: 2,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.backBg,
    overflow: 'hidden',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 14,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  updated: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 6,
    marginBottom: 20,
  },
  section: {
    marginBottom: 22,
    gap: 8,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 23,
    color: COLORS.text,
    textAlign: 'left',
  },
  bottomSpace: {
    height: 20,
  },
});
