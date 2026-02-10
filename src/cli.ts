#!/usr/bin/env node
/**
 * Project Opportunity Tracker CLI - Enhanced
 */

import { ProjectTracker } from './tracker.js';
import inquirer from 'inquirer';
import chalk from 'chalk';
import open from 'open';

const tracker = new ProjectTracker();

async function main(): Promise<void> {
  console.log(chalk.cyan('\n🏗️ Project Opportunity Tracker - ENHANCED\n'));
  console.log(chalk.gray('Intelligence • Alerts • Bid Tracking • Contact Matching\n'));

  while (true) {
    const { action } = await inquirer.prompt<{ action: string }>({
      type: 'list',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { name: '📊 Analytics Dashboard', value: 'dashboard' },
        { name: '🎯 MEP Opportunities', value: 'mep' },
        { name: '📅 Upcoming Bids', value: 'bids' },
        { name: '🔍 Search Projects', value: 'search' },
        { name: '📍 Bay Area Focus', value: 'bayarea' },
        { name: '🏥 Healthcare Projects', value: 'healthcare' },
        { name: '🖥️ Data Center Projects', value: 'datacenter' },
        { name: '🔔 Alert Rules', value: 'alerts' },
        { name: '👥 Find Contacts', value: 'contacts' },
        { name: '➕ Add Project', value: 'add' },
        { name: '🚪 Exit', value: 'exit' },
      ],
    });

    if (action === 'exit') {
      console.log(chalk.green('\n👋 Goodbye!\n'));
      break;
    }

    switch (action) {
      case 'dashboard':
        console.log(tracker.getAnalytics());
        break;
      case 'mep':
        await listMEP();
        break;
      case 'bids':
        await listUpcomingBids();
        break;
      case 'search':
        await searchProjects();
        break;
      case 'bayarea':
        await listByRegion('San Francisco Bay Area');
        break;
      case 'healthcare':
        await listByType('healthcare');
        break;
      case 'datacenter':
        await listByType('data_center');
        break;
      case 'alerts':
        await manageAlerts();
        break;
      case 'contacts':
        await findContacts();
        break;
      case 'add':
        await addProject();
        break;
    }
  }
}

async function listMEP(): Promise<void> {
  const projects = tracker.filterMEPOpportunities();
  
  console.log(chalk.cyan(`\n🎯 MEP Opportunities (${projects.length} total)\n`));
  
  for (const project of projects) {
    const daysToBid = project.bidDate 
      ? Math.ceil((new Date(project.bidDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null;
    
    console.log(`${project.bidDate ? `📅 ${daysToBid}d` : '📋'} ${chalk.white(project.name)}`);
    console.log(`   ${project.location} • ${project.type} • ${project.size || 'TBD'}`);
    if (project.bidDate) {
      console.log(`   Bid: ${project.bidDate}`);
    }
    if (project.keywords.length > 0) {
      console.log(`   🔑 ${project.keywords.join(', ')}`);
    }
    console.log('');
  }
}

async function listUpcomingBids(): Promise<void> {
  const projects = tracker.getUpcomingBids(30);
  
  console.log(chalk.cyan(`\n📅 Upcoming Bids (Next 30 Days) - ${projects.length} projects\n`));
  
  for (const project of projects) {
    const daysToBid = Math.ceil((new Date(project.bidDate!).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    
    console.log(`${daysToBid === 0 ? '🔥' : '📅'} ${chalk.white(project.name)} ${chalk.red(`(${daysToBid} days)`)}`);
    console.log(`   ${project.location} • ${project.size || 'TBD'}`);
    console.log(`   ${project.notes?.slice(0, 80)}...`);
    console.log('');
  }
}

async function searchProjects(): Promise<void> {
  const { query } = await inquirer.prompt<{ query: string }>({
    type: 'input',
    name: 'query',
    message: 'Search projects:',
  });

  const results = tracker.search(query);
  
  console.log(chalk.cyan(`\n🔍 Found ${results.length} projects matching "${query}"\n`));
  
  for (const project of results.slice(0, 10)) {
    console.log(`• ${project.name} - ${project.location} (${project.status})`);
  }
}

async function listByRegion(region: string): Promise<void> {
  const projects = tracker.filterByRegion(region);
  
  console.log(chalk.cyan(`\n📍 ${region} Projects (${projects.length})\n`));
  
  for (const project of projects) {
    console.log(`• ${project.name}`);
    console.log(`  ${project.type} • ${project.size || 'TBD'}`);
    console.log(`  Status: ${project.status} | Bid: ${project.bidDate || 'TBD'}`);
    console.log('');
  }
}

async function listByType(type: string): Promise<void> {
  const projects = tracker.filterByType(type);
  
  const labels: Record<string, string> = {
    'healthcare': 'Healthcare',
    'data_center': 'Data Center',
    'commercial': 'Commercial',
    'industrial': 'Industrial',
  };
  
  console.log(chalk.cyan(`\n${labels[type]} Projects (${projects.length})\n`));
  
  for (const project of projects) {
    const totalValue = project.estimatedValue 
      ? `$${(project.estimatedValue / 1000000).toFixed(0)}M` 
      : 'TBD';
    
    console.log(`• ${project.name} ${chalk.gray(`(${totalValue})`)}`);
    console.log(`  ${project.location} • ${project.status}`);
    if (project.bidDate) {
      const days = Math.ceil((new Date(project.bidDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      console.log(`  Bid: ${project.bidDate} (${days} days)`);
    }
    console.log('');
  }
}

async function manageAlerts(): Promise<void> {
  const { action } = await inquirer.prompt<{ action: string }>({
    type: 'list',
    name: 'action',
    message: 'Alert Management',
    choices: [
      { name: '📋 List Alert Rules', value: 'list' },
      { name: '➕ Create Alert', value: 'create' },
      { name: '🔔 Check Alerts', value: 'check' },
    ],
  });

  switch (action) {
    case 'list':
      console.log(chalk.yellow('\nAlert rules feature coming soon'));
      break;
    case 'create':
      await createAlert();
      break;
    case 'check':
      const triggered = tracker.checkAlerts();
      if (triggered.length > 0) {
        console.log(chalk.green(`\n✅ ${triggered.length} alerts triggered`));
        for (const p of triggered) {
          console.log(`  • ${p.name}`);
        }
      } else {
        console.log(chalk.gray('\nNo new alerts'));
      }
      break;
  }
}

async function createAlert(): Promise<void> {
  const { name, keywords, location } = await inquirer.prompt<{
    name: string;
    keywords: string;
    location: string;
  }>({
    type: 'input',
    name: 'name',
    message: 'Alert name:',
  }, {
    type: 'input',
    name: 'keywords',
    message: 'Keywords (comma-separated):',
  }, {
    type: 'input',
    name: 'location',
    message: 'Locations (comma-separated):',
  });

  const alert = tracker.createAlert(
    name,
    keywords.split(',').map(k => k.trim()),
    location.split(',').map(l => l.trim())
  );

  console.log(chalk.green(`\n✅ Alert "${name}" created`));
}

async function findContacts(): Promise<void> {
  const projects = tracker.filterMEPOpportunities();
  
  const { selected } = await inquirer.prompt<{ selected: string }>({
    type: 'list',
    name: 'selected',
    message: 'Select project:',
    choices: projects.map(p => ({
      name: `${p.name} - ${p.owner || 'Unknown owner'}`,
      value: p.id,
    })),
  });

  const project = tracker.getProject(selected);
  if (!project) return;

  const contacts = tracker.findContactsForProject(project);
  
  console.log(chalk.cyan(`\n👥 Potential Contacts for ${project.name}\n`));
  
  if (contacts.length > 0) {
    for (const contact of contacts) {
      console.log(`  • ${contact}`);
    }
  } else {
    console.log('  No contacts identified');
  }
  
  console.log(chalk.yellow('\n💡 Tip: Connect with LinkedIn CRM to find real contacts'));
}

async function addProject(): Promise<void> {
  const answers = await inquirer.prompt([
    { type: 'input', name: 'name', message: 'Project name:' },
    { type: 'input', name: 'location', message: 'Location:' },
    { type: 'list', name: 'type', message: 'Type:', choices: ['healthcare', 'data_center', 'commercial', 'industrial', 'education', 'other'] },
    { type: 'list', name: 'status', message: 'Status:', choices: ['announced', 'bidding', 'construction', 'completed'] },
    { type: 'input', name: 'size', message: 'Size (optional):' },
    { type: 'input', name: 'bidDate', message: 'Bid date YYYY-MM-DD (optional):' },
    { type: 'input', name: 'owner', message: 'Owner (optional):' },
    { type: 'input', name: 'notes', message: 'Notes:' },
  ]);

  const project = tracker.addProject({
    name: answers.name,
    location: answers.location,
    region: tracker.detectRegion(answers.location),
    type: answers.type,
    status: answers.status,
    size: answers.size || undefined,
    estimatedValue: tracker.extractValue(answers.size) || undefined,
    bidDate: answers.bidDate || undefined,
    owner: answers.owner || undefined,
    notes: answers.notes || undefined,
    source: 'manual',
  });

  console.log(chalk.green(`\n✅ Added: ${project.name}`));
}

main().catch(console.error);
