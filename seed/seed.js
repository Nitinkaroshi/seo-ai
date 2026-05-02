'use strict';

// Optional convenience seeder. Creates a demo user + sample project so you can drive the API end-to-end.
const { connectMongo, disconnectMongo } = require('../src/config/db');
const { Project, User } = require('../src/models');
const { sign } = require('../src/utils/jwt');

const DEMO_EMAIL = 'demo@seo-ai.local';
const DEMO_PASSWORD = 'demo-password-123';

async function main() {
  await connectMongo();

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      email: DEMO_EMAIL,
      passwordHash: await User.hashPassword(DEMO_PASSWORD),
      name: 'Demo User',
      plan: 'pro',
    });
    console.log('Created demo user:', user.email, '(password:', DEMO_PASSWORD, ')');
  } else {
    console.log('Demo user exists:', user.email);
  }

  let project = await Project.findOne({ owner: user._id, name: 'Sample SaaS' });
  if (!project) {
    project = await Project.create({
      owner: user._id,
      name: 'Sample SaaS',
      url: 'https://example.com',
      keywords: ['ai writing tool', 'content automation', 'seo content'],
      industry: 'saas',
      location: 'us',
      preferredProvider: 'openai',
    });
    console.log('Created project:', project._id.toString());
  } else {
    console.log('Sample project already exists:', project._id.toString());
  }

  console.log('\nDemo JWT (paste into Authorization: Bearer <token>):');
  console.log(sign({ sub: user._id.toString(), email: user.email }));

  await disconnectMongo();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
