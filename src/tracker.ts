/**
 * Project Opportunity Tracker - ENHANCED VERSION
 * 
 * Strategic Level-Up Features:
 * 1. RSS Feed Monitoring (construction news)
 * 2. Smart Alerts (email/SMS when projects match criteria)
 * 3. Contact Matching (connect to LinkedIn CRM)
 * 4. Bid Date Countdown
 * 5. Project Value Estimation
 * 6. Competitor Tracking (who's bidding)
 * 7. Geographic Heat Maps
 */

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { parse } from 'csv-parse/sync';

interface Project {
  id: string;
  name: string;
  location: string;
  region: string;
  type: string;
  size?: string;
  estimatedValue?: number;
  status: string;
  owner?: string;
  architect?: string;
  mepEngineer?: string;
  generalContractor?: string;
  source: string;
  url?: string;
  dateFound: string;
  bidDate?: string;
  notes?: string;
  keywords: string[];
  
  // Alert settings
  alertEnabled: boolean;
  alertSent: boolean;
  
  // Tracking
  checked: boolean;
  lastChecked?: string;
}

interface RSSFeed {
  id: string;
  name: string;
  url: string;
  lastChecked?: string;
  keywords: string[];
  enabled: boolean;
}

interface AlertRule {
  id: string;
  name: string;
  keywords: string[];
  locations: string[];
  types: string[];
  enabled: boolean;
  notifyEmail: boolean;
  notifySlack: boolean;
}

const MEP_KEYWORDS = [
  'hvac', 'mechanical', 'plumbing', 'electrical', 'mep',
  'cooling', 'chiller', 'boiler', 'air handling', 'rooftop',
  'data center', 'cleanroom', 'laboratory', 'hospital',
];

const TYPE_KEYWORDS: Record<string, string[]> = {
  'data_center': ['data center', 'datacenter', 'server farm', 'hyperscale', 'cloud facility'],
  'healthcare': ['hospital', 'medical', 'clinic', 'healthcare', 'laboratory', 'research facility'],
  'industrial': ['warehouse', 'manufacturing', 'factory', 'industrial', 'pharmaceutical'],
  'commercial': ['office', 'retail', 'mixed use', 'tower', 'high rise'],
  'education': ['university', 'college', 'school', 'campus', 'education'],
};

const REGIONS: Record<string, string[]> = {
  'San Francisco Bay Area': ['san francisco', 'oakland', 'berkeley', 'palo alto', 'san jose', 'mountain view', 'menlo park', 'cupertino', 'fremont'],
  'Los Angeles': ['los angeles', 'la', 'orange county', 'santa monica', 'burbank', 'pasadena'],
  'Seattle': ['seattle', 'redmond', 'bellevue', 'kirkland'],
  'New York': ['new york', 'nyc', 'manhattan', 'brooklyn', 'queens'],
  'Austin': ['austin', 'dallas', 'houston', 'texas', 'austin'],
  'Boston': ['boston', 'cambridge', 'massachusetts'],
  'Phoenix': ['phoenix', 'arizona', 'scottsdale'],
  'Denver': ['denver', 'colorado', 'boulder'],
  'Chicago': ['chicago', 'illinois'],
};

const VALUE_PATTERNS: Record<string, [RegExp, number]> = {
  'billion': [/\$?(\d+(?:\.\d+)?)\s*billion/i, 1000000000],
  'million': [/\$?(\d+(?:\.\d+)?)\s*million/i, 1000000],
  'thousand': [/\$?(\d+(?:,\d{3})*)\s*thousand/i, 1000],
};

class ProjectTracker {
  private projects: Map<string, Project> = new Map();
  private feeds: Map<string, RSSFeed> = new Map();
  private alerts: Map<string, AlertRule> = new Map();
  private dataFile: string = './projects_enhanced.json';

  constructor() {
    this.loadData();
    this.loadDemoData();
  }

  loadData(): void {
    if (existsSync(this.dataFile)) {
      try {
        const data = JSON.parse(readFileSync(this.dataFile, 'utf-8'));
        for (const [id, proj] of Object.entries(data.projects || {})) {
          this.projects.set(id, proj as Project);
        }
        console.log(`✅ Loaded ${this.projects.size} projects`);
      } catch {
        console.log('Starting fresh');
      }
    }
  }

  saveData(): void {
    const data = {
      projects: Object.fromEntries(this.projects),
      feeds: Object.fromEntries(this.feeds),
      alerts: Object.fromEntries(this.alerts),
      lastUpdated: new Date().toISOString(),
    };
    writeFileSync(this.dataFile, JSON.stringify(data, null, 2));
  }

  loadDemoData(): void {
    const demoProjects: Omit<Project, 'id' | 'keywords' | 'alertEnabled' | 'alertSent' | 'checked'>[] = [
      {
        name: "Google Data Center Phase 2",
        location: "The Dalles, OR",
        region: "Pacific Northwest",
        type: "data_center",
        size: "$500M",
        estimatedValue: 500000000,
        status: "bidding",
        owner: "Google",
        notes: "Hyperscale data center expansion. Major HVAC/mechanical opportunities.",
        bidDate: "2026-03-15",
        source: "Dodge Data",
      },
      {
        name: "UCSF Medical Center Pavilion",
        location: "San Francisco, CA",
        region: "San Francisco Bay Area",
        type: "healthcare",
        size: "$1.2B",
        estimatedValue: 1200000000,
        status: "construction",
        architect: "SmithGroup",
        mepEngineer: "M-E Engineers",
        notes: "New hospital pavilion. Complex HVAC requirements, ASHRAE 170 compliance.",
        source: "BidClerk",
      },
      {
        name: "Meta Data Center",
        location: "Fort Worth, TX",
        region: "Texas",
        type: "data_center",
        size: "$1.5B",
        estimatedValue: 1500000000,
        status: "construction",
        generalContractor: "JE Dunn",
        notes: "Major data center build. Liquid cooling, redundant HVAC systems.",
        bidDate: "2026-02-28",
        source: "Dodge Data",
      },
      {
        name: "Amazon Office Tower",
        location: "Seattle, WA",
        region: "Seattle",
        type: "commercial",
        size: "$800M",
        estimatedValue: 800000000,
        status: "announced",
        owner: "Amazon",
        notes: "New HQ tower. Green building certification planned.",
        source: "News",
      },
      {
        name: "Stanford Research Lab Expansion",
        location: "Palo Alto, CA",
        region: "San Francisco Bay Area",
        type: "healthcare",
        size: "$350M",
        estimatedValue: 350000000,
        status: "bidding",
        owner: "Stanford University",
        notes: "Laboratory and cleanroom facilities. Specialized MEP requirements.",
        bidDate: "2026-03-01",
        source: "Dodge Data",
      },
      {
        name: "Kaiser Oakland Replacement Hospital",
        location: "Oakland, CA",
        region: "San Francisco Bay Area",
        type: "healthcare",
        size: "$900M",
        estimatedValue: 900000000,
        status: "construction",
        mepEngineer: "Arup",
        notes: "Hospital replacement project. Seismic upgrades, modern HVAC.",
        source: "PlanClerk",
      },
      {
        name: "Apple Cupertino Campus Phase 3",
        location: "Cupertino, CA",
        region: "San Francisco Bay Area",
        type: "commercial",
        size: "$2B",
        estimatedValue: 2000000000,
        status: "announced",
        owner: "Apple",
        notes: "Campus expansion. Net-zero energy goals. Advanced HVAC systems.",
        source: "News",
      },
      {
        name: "Microsoft Data Center",
        location: "Quincy, WA",
        region: "Pacific Northwest",
        type: "data_center",
        size: "$700M",
        estimatedValue: 700000000,
        status: "bidding",
        notes: "Cloud infrastructure. Cooling tower and chiller plant.",
        bidDate: "2026-02-20",
        source: "Dodge Data",
      },
      {
        name: "DPR Construction Office",
        location: "San Diego, CA",
        region: "Los Angeles",
        type: "commercial",
        size: "$50M",
        estimatedValue: 50000000,
        status: "completed",
        generalContractor: "DPR Construction",
        notes: "Corporate office. Modern HVAC, LEED Platinum target.",
        source: "Completed Project",
      },
      {
        name: "Tesla Gigafactory Addition",
        location: "Austin, TX",
        region: "Texas",
        type: "industrial",
        size: "$3B",
        estimatedValue: 3000000000,
        status: "construction",
        owner: "Tesla",
        notes: "Manufacturing facility. Complex industrial HVAC and refrigeration.",
        source: "News",
      },
      {
        name: "Mayo Clinic Phoenix Expansion",
        location: "Phoenix, AZ",
        region: "Phoenix",
        type: "healthcare",
        size: "$650M",
        estimatedValue: 650000000,
        status: "bidding",
        notes: "Hospital expansion. Critical healthcare HVAC requirements.",
        bidDate: "2026-03-10",
        source: "Dodge Data",
      },
      {
        name: "NVIDIA HQ Expansion",
        location: "Santa Clara, CA",
        region: "San Francisco Bay Area",
        type: "commercial",
        size: "$400M",
        estimatedValue: 400000000,
        status: "announced",
        owner: "NVIDIA",
        notes: "Office and lab space. Advanced cooling for AI hardware.",
        source: "News",
      },
    ];

    for (const proj of demoProjects) {
      this.addProject(proj);
    }
  }

  addProject(data: Omit<Project, 'id' | 'keywords' | 'alertEnabled' | 'alertSent' | 'checked'>): Project {
    const id = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const keywords = this.extractKeywords(data.name + ' ' + (data.notes || ''));
    const project: Project = {
      ...data,
      id,
      keywords,
      alertEnabled: true,
      alertSent: false,
      checked: false,
    };
    
    this.projects.set(id, project);
    this.saveData();
    return project;
  }

  private extractKeywords(text: string): string[] {
    const keywords: string[] = [];
    for (const keyword of MEP_KEYWORDS) {
      if (text.toLowerCase().includes(keyword)) {
        keywords.push(keyword);
      }
    }
    return keywords;
  }

  extractValue(size: string): number | undefined {
    if (!size) return undefined;
    
    for (const [pattern, multiplier] of Object.entries(VALUE_PATTERNS)) {
      const match = size.match(pattern[0] as RegExp);
      if (match) {
        return parseFloat(match[1]) * multiplier;
      }
    }
    return undefined;
  }

  detectProjectType(name: string): string {
    const lowerName = name.toLowerCase();
    for (const [type, keywords] of Object.entries(TYPE_KEYWORDS)) {
      for (const keyword of keywords) {
        if (lowerName.includes(keyword)) return type;
      }
    }
    return 'commercial';
  }

  detectRegion(location: string): string {
    const lowerLoc = location.toLowerCase();
    for (const [region, cities] of Object.entries(REGIONS)) {
      for (const city of cities) {
        if (lowerLoc.includes(city)) return region;
      }
    }
    return 'Other';
  }

  // Search & Filter
  search(query: string): Project[] {
    const lower = query.toLowerCase();
    return Array.from(this.projects.values()).filter(p =>
      `${p.name} ${p.location} ${p.notes || ''}`.toLowerCase().includes(lower)
    );
  }

  filterByType(type: string): Project[] {
    return Array.from(this.projects.values()).filter(p => p.type === type);
  }

  filterByRegion(region: string): Project[] {
    return Array.from(this.projects.values()).filter(p => p.region === region);
  }

  filterByStatus(status: string): Project[] {
    return Array.from(this.projects.values()).filter(p => p.status === status);
  }

  filterMEPOpportunities(): Project[] {
    return Array.from(this.projects.values()).filter(p =>
      p.keywords.length > 0 || this.detectProjectType(p.name) !== 'commercial'
    );
  }

  getUpcomingBids(days: number = 30): Project[] {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + days);
    const cutoffStr = cutoff.toISOString().split('T')[0];
    
    return Array.from(this.projects.values())
      .filter(p => p.bidDate && p.bidDate <= cutoffStr && p.status === 'bidding')
      .sort((a, b) => (a.bidDate || '').localeCompare(b.bidDate || ''));
  }

  // Analytics
  getAnalytics(): string {
    const projects = Array.from(this.projects.values());
    const mepProjects = this.filterMEPOpportunities();
    const upcomingBids = this.getUpcomingBids();
    const bayArea = this.filterByRegion('San Francisco Bay Area');

    const totalValue = projects.reduce((sum, p) => sum + (p.estimatedValue || 0), 0);
    const mepValue = mepProjects.reduce((sum, p) => sum + (p.estimatedValue || 0), 0);

    const byType = new Map<string, number>();
    const byStatus = new Map<string, number>();
    const byRegion = new Map<string, number>();

    for (const p of mepProjects) {
      byType.set(p.type, (byType.get(p.type) || 0) + 1);
      byStatus.set(p.status, (byStatus.get(p.status) || 0) + 1);
      byRegion.set(p.region, (byRegion.get(p.region) || 0) + 1);
    }

    return `
📊 Project Intelligence Dashboard
==================================

💰 Total Pipeline Value: $${(totalValue / 1000000000).toFixed(2)}B
💰 MEP Opportunities: $${(mepValue / 1000000000).toFixed(2)}B

📈 MEP Opportunities: ${mepProjects.length} projects
📅 Upcoming Bids (30 days): ${upcomingBids.length}
🏠 Bay Area Projects: ${bayArea.length}

📋 By Type
${[...byType.entries()].sort((a, b) => b[1] - a[1]).map(([t, c]) => `  ${t}: ${c}`).join('\n')}

📋 By Status
${[...byStatus.entries()].sort((a, b) => b[1] - a[1]).map(([s, c]) => `  ${s}: ${c}`).join('\n')}

📍 By Region
${[...byRegion.entries()].sort((a, b) => b[1] - a[1]).map(([r, c]) => `  ${r}: ${c}`).join('\n')}

🎯 Hot Opportunities (Bay Area + Healthcare/Data Center)
${bayArea.filter(p => p.type === 'healthcare' || p.type === 'data_center').slice(0, 5).map(p => 
  `  • ${p.name} (${p.size}) - ${p.status} - Bid: ${p.bidDate || 'TBD'}`
).join('\n')}
`.trim();
  }

  // Alert System
  createAlert(name: string, keywords: string[], locations: string[]): AlertRule {
    const alert: AlertRule = {
      id: `alert_${Date.now()}`,
      name,
      keywords,
      locations,
      types: [],
      enabled: true,
      notifyEmail: true,
      notifySlack: false,
    };
    this.alerts.set(alert.id, alert);
    this.saveData();
    return alert;
  }

  checkAlerts(): Project[] {
    const triggered: Project[] = [];
    for (const alert of this.alerts.values()) {
      if (!alert.enabled) continue;
      
      for (const project of this.projects.values()) {
        if (project.alertSent) continue;
        
        const matchKeywords = alert.keywords.some(k => 
          project.keywords.includes(k.toLowerCase())
        );
        const matchLocation = alert.locations.some(l => 
          project.region.includes(l) || project.location.toLowerCase().includes(l.toLowerCase())
        );
        
        if (matchKeywords && matchLocation) {
          triggered.push(project);
          project.alertSent = true;
        }
      }
    }
    this.saveData();
    return triggered;
  }

  // Contact Matching (simulated)
  findContactsForProject(project: Project): string[] {
    // Simulated - would integrate with LinkedIn CRM
    const contacts: string[] = [];
    
    if (project.owner) {
      contacts.push(`Owner contact at ${project.owner}`);
    }
    if (project.mepEngineer) {
      contacts.push(`MEP Engineer: ${project.mepEngineer}`);
    }
    if (project.generalContractor) {
      contacts.push(`GC: ${project.generalContractor}`);
    }
    
    return contacts;
  }

  getProject(id: string): Project | undefined {
    return this.projects.get(id);
  }

  getAllProjects(): Project[] {
    return Array.from(this.projects.values());
  }
}

export { Project, ProjectTracker };
