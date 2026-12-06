require('dotenv').config();
const sequelize = require('./config/db');
const Candidate = require('./models/Candidate');
const EmailTemplate = require('./models/EmailTemplate');

const sampleCandidates = [
  {
    fullName: 'Alex Morgan',
    email: 'alex.morgan@techcorp.io',
    phone: '+1 (555) 234-5678',
    skills: 'Angular, TypeScript, RxJS, HTML/CSS, Tailwind',
    experience: 4,
    jobPosition: 'Frontend Engineer',
    status: 'Interview',
    remarks: 'Strong Angular fundamentals and reactive patterns. Cultural fit interview scheduled for Thursday.'
  },
  {
    fullName: 'David Chen',
    email: 'david.chen@clouddev.net',
    phone: '+1 (555) 345-6789',
    skills: 'Node.js, Express, MySQL, PostgreSQL, Docker, AWS',
    experience: 6,
    jobPosition: 'Backend Developer',
    status: 'Screening',
    remarks: 'Strong experience with distributed architectures. Notice period: 30 days.'
  },
  {
    fullName: 'Elena Rostova',
    email: 'elena.rostova@designlab.co',
    phone: '+1 (555) 456-7890',
    skills: 'Figma, UI/UX Design, Wireframing, User Research, Prototyping',
    experience: 3,
    jobPosition: 'UI/UX Designer',
    status: 'Applied',
    remarks: 'Impressive portfolio of SaaS dashboards and design systems.'
  },
  {
    fullName: 'Marcus Vance',
    email: 'marcus.vance@opscloud.org',
    phone: '+1 (555) 567-8901',
    skills: 'Kubernetes, Docker, Terraform, CI/CD, Linux, AWS',
    experience: 8,
    jobPosition: 'DevOps Engineer',
    status: 'Selected',
    remarks: 'Offer letter extended and accepted! Expected start date: Jan 15th.'
  },
  {
    fullName: 'Sophia Martinez',
    email: 'sophia.m@fullstacklabs.com',
    phone: '+1 (555) 678-9012',
    skills: 'Angular, Node.js, TypeScript, REST API, MongoDB',
    experience: 5,
    jobPosition: 'Full Stack Engineer',
    status: 'Interview',
    remarks: 'Completed technical coding round with score 94%. Moving to final managerial round.'
  },
  {
    fullName: 'Liam Patel',
    email: 'liam.patel@qaautomate.io',
    phone: '+1 (555) 789-0123',
    skills: 'Cypress, Jest, Selenium, Automation Testing, TypeScript',
    experience: 2,
    jobPosition: 'QA Engineer',
    status: 'Rejected',
    remarks: 'Good attitude but lacked required experience with automation framework creation.'
  }
];

const seedData = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync();
    
    const count = await Candidate.count();
    if (count === 0) {
      await Candidate.bulkCreate(sampleCandidates);
      console.log(`Successfully seeded ${sampleCandidates.length} candidate profiles!`);
    } else {
      console.log(`Database already has ${count} candidates. Skipping candidate seed.`);
    }

    const templateCount = await EmailTemplate.count();
    if (templateCount === 0) {
      await EmailTemplate.bulkCreate([
        {
          position: 'Site Engineer',
          templateName: 'Site Engineer Interview Invitation',
          subject: 'Interview Invitation for Site Engineer Role - Sathlokhar Synergies E&C Global Limited',
          description: 'Standard interview call letter for Site Engineer candidates',
          content: `Dear {{candidateName}},

Thank you for your application for the Site Engineer position with Sathlokhar Synergies E&C Global Limited. We reviewed your profile and are pleased to invite you for an interview.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
• Venue: FUNCTIONAL OFFICE, 5171, 9th St, near Anitha Hospital, Srinivasa Nagar, Ram Nagar, Madipakkam, Chennai, Tamil Nadu 600091

Please be on Formal Dress and bring your updated resume.

If you have any questions or require rescheduling, kindly reply to this email.

Best regards,
HR & Recruitment Team
Dinesh Kumar - 7401415749
Sathlokhar Synergies  E&C Global Limited`
        },
        {
          position: 'Telecaller',
          templateName: 'Telecaller Interview Invitation',
          subject: 'Interview Call: Telecaller Executive Role',
          description: 'Interview invitation for Telecaller role',
          content: `Dear {{candidateName}},

We are pleased to invite you for an interview for the Telecaller position.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
• Venue: FUNCTIONAL OFFICE, 5171, 9th St, near Anitha Hospital, Srinivasa Nagar, Ram Nagar, Madipakkam, Chennai, Tamil Nadu 600091

Please be on Formal Dress and bring your updated resume.

If you have any questions or require rescheduling, kindly reply to this email.

Best regards,
HR & Recruitment Team
Dinesh Kumar - 7401415749
Sathlokhar Synergies  E&C Global Limited`
        },
        {
          position: 'Developer',
          templateName: 'Developer Technical Interview',
          subject: 'Interview Schedule for Developer Position',
          description: 'Technical interview for developers',
          content: `Dear {{candidateName}},

Thank you for applying for the Developer position. We would like to invite you for an interview.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
• Venue: FUNCTIONAL OFFICE, 5171, 9th St, near Anitha Hospital, Srinivasa Nagar, Ram Nagar, Madipakkam, Chennai, Tamil Nadu 600091

Please be on Formal Dress and bring your updated resume.

If you have any questions or require rescheduling, kindly reply to this email.

Best regards,
HR & Recruitment Team
Dinesh Kumar - 7401415749
Sathlokhar Synergies  E&C Global Limited`
        },
        {
          position: 'Frontend Engineer',
          templateName: 'Frontend Engineer Interview Invitation',
          subject: 'Interview Invitation: Frontend Engineer Role',
          description: 'Interview schedule for frontend engineers',
          content: `Dear {{candidateName}},

Thank you for your interest in the Frontend Engineer role. We are pleased to invite you for an interview.

Interview Details:
• Position: {{position}}
• Date: {{interviewDate}}
• Time: {{interviewTime}}
• Venue: FUNCTIONAL OFFICE, 5171, 9th St, near Anitha Hospital, Srinivasa Nagar, Ram Nagar, Madipakkam, Chennai, Tamil Nadu 600091

Please be on Formal Dress and bring your updated resume.

If you have any questions or require rescheduling, kindly reply to this email.

Best regards,
HR & Recruitment Team
Dinesh Kumar - 7401415749
Sathlokhar Synergies  E&C Global Limited`
        }
      ]);
      console.log(`Successfully seeded default email templates!`);
    } else {
      console.log(`Database already has ${templateCount} email templates. Skipping template seed.`);
    }
    process.exit(0);
  } catch (error) {
    console.error('Error seeding candidates:', error);
    process.exit(1);
  }
};

seedData();
