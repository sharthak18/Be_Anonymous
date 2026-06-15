export interface PersonalProfile {
  firstName: string;
  lastName: string;
  emails: string[];
  phones: string[];
  city: string;
  state: string;
  country: string;
  zipCode: string;
  dob: string;
  jurisdiction: 'CCPA' | 'GDPR' | 'General';
}

export interface SMTPConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  senderName: string;
}

export interface UserProfile {
  personal: PersonalProfile;
  smtp: SMTPConfig;
}

export interface DataBroker {
  id: string;
  name: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  method: 'Email' | 'Web Form' | 'Phone';
  optOutEmail: string;
  optOutUrl: string;
  jurisdiction: string[];
  instructions: string;
}

export interface ProgressHistoryItem {
  status: string;
  timestamp: string;
}

export interface BrokerProgress {
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'SENT' | 'COMPLETED' | 'REJECTED';
  notes: string;
  updatedAt: string;
  history: ProgressHistoryItem[];
}

export interface ProgressState {
  [brokerId: string]: BrokerProgress;
}
