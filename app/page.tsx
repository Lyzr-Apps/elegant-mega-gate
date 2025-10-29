'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertCircle, CheckCircle2, Clock, Mail, Users, TrendingUp, Download, Send, Eye } from 'lucide-react'

// Type definitions
interface Lead {
  id: string
  first_name: string
  last_name: string
  email: string
  company: string
  title?: string
}

interface EnrichedLead {
  lead_id: string
  original_data: Lead
  enriched_data: {
    job_title: string
    seniority_level: string
    company_size: string
    industry: string
    department: string
    recent_news: string
    linkedin_profile: string
    phone: string
    direct_email: string
  }
  enrichment_status: string
  confidence_score: number
  enrichment_timestamp: string
}

interface GeneratedEmail {
  lead_id: string
  prospect_name: string
  prospect_email: string
  prospect_company: string
  generated_email: {
    subject_line: string[]
    body: string
    tone: string
    personalization_score: number
    key_personalization_elements: string[]
  }
  generation_status: string
  generated_timestamp: string
}

interface SentEmail {
  lead_id: string
  prospect_name: string
  prospect_email: string
  subject_line: string
  send_status: string
  gmail_message_id: string
  sent_timestamp: string
  error_message?: string
  error_type?: string
}

interface WorkflowResult {
  workflow_status: string
  stage: string
  leads_processed: {
    total: number
    enriched: number
    emailed: number
    sent: number
  }
  enriched_leads_with_emails: Array<any>
  errors: string[]
  campaign_summary: {
    campaign_id: string
    campaign_name: string
    total_leads: number
    enrichment_rate: number
    email_generation_rate: number
    send_rate: number
    estimated_roi: number
  }
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    success: { bg: 'bg-green-100', text: 'text-green-800', icon: <CheckCircle2 className="w-4 h-4" /> },
    pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: <Clock className="w-4 h-4" /> },
    failed: { bg: 'bg-red-100', text: 'text-red-800', icon: <AlertCircle className="w-4 h-4" /> },
    processing: { bg: 'bg-blue-100', text: 'text-blue-800', icon: <Clock className="w-4 h-4" /> },
  }
  const variant = variants[status.toLowerCase()] || variants.pending
  return (
    <Badge className={`${variant.bg} ${variant.text} gap-1`}>
      {variant.icon}
      {status}
    </Badge>
  )
}

// Lead upload and processing component
function LeadUploadSection() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [csvInput, setCsvInput] = useState('')
  const [campaignName, setCampaignName] = useState('')
  const [campaignId, setCampaignId] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [workflowResult, setWorkflowResult] = useState<WorkflowResult | null>(null)
  const [selectedLead, setSelectedLead] = useState<any | null>(null)

  const parseCsv = () => {
    const lines = csvInput.trim().split('\n')
    if (lines.length < 2) {
      alert('Please enter valid CSV data')
      return
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
    const parsed: Lead[] = lines.slice(1).map((line, idx) => {
      const values = line.split(',').map(v => v.trim())
      return {
        id: `lead_${idx + 1}`,
        first_name: values[headers.indexOf('first_name')] || '',
        last_name: values[headers.indexOf('last_name')] || '',
        email: values[headers.indexOf('email')] || '',
        company: values[headers.indexOf('company')] || '',
        title: values[headers.indexOf('title')] || '',
      }
    }).filter(lead => lead.email && lead.company)

    if (parsed.length === 0) {
      alert('No valid leads found. Ensure CSV has email and company columns.')
      return
    }

    setLeads(parsed)
    setCsvInput('')
  }

  const handleProcessLeads = async () => {
    if (leads.length === 0 || !campaignName || !campaignId) {
      alert('Please provide leads, campaign name, and campaign ID')
      return
    }

    setIsProcessing(true)
    try {
      const leadsData = {
        campaign_id: campaignId,
        campaign_name: campaignName,
        leads: leads,
        user_data: {
          user_id: 'user_default',
          timezone: 'UTC'
        }
      }

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Orchestrate complete SDR workflow for campaign "${campaignName}". Here is the leads data: ${JSON.stringify(leadsData)}. Execute the following steps: 1) Enrich all leads using Apollo data (get job titles, seniority levels, company details, contact info, recent news). 2) Generate personalized email subject lines and bodies for each enriched lead. 3) Prepare emails for sending. Return comprehensive workflow status including all enriched leads with generated emails, success/failure counts, and campaign metrics.`,
          agent_id: '69029d37cb70cd01d3078250',
        }),
      })

      const data = await response.json()

      if (data.success && data.response) {
        const result = typeof data.response === 'string' ? JSON.parse(data.response) : data.response
        setWorkflowResult(result)
        setLeads([])
        setCampaignName('')
        setCampaignId('')
      } else {
        alert('Workflow failed: ' + (data.raw_response || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error processing leads:', error)
      alert('Error processing leads: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setIsProcessing(false)
    }
  }

  if (workflowResult) {
    return (
      <div className="space-y-4">
        <Card className="border-2 border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-900 flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6" />
              Workflow Complete
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="p-3 bg-white rounded border">
                <p className="text-xs text-gray-600 font-semibold">TOTAL LEADS</p>
                <p className="text-2xl font-bold text-gray-900">{workflowResult.leads_processed.total}</p>
              </div>
              <div className="p-3 bg-white rounded border">
                <p className="text-xs text-gray-600 font-semibold">ENRICHED</p>
                <p className="text-2xl font-bold text-blue-600">{workflowResult.leads_processed.enriched}</p>
              </div>
              <div className="p-3 bg-white rounded border">
                <p className="text-xs text-gray-600 font-semibold">EMAILED</p>
                <p className="text-2xl font-bold text-purple-600">{workflowResult.leads_processed.emailed}</p>
              </div>
              <div className="p-3 bg-white rounded border">
                <p className="text-xs text-gray-600 font-semibold">SENT</p>
                <p className="text-2xl font-bold text-green-600">{workflowResult.leads_processed.sent}</p>
              </div>
            </div>

            {workflowResult.campaign_summary && (
              <div className="bg-white p-4 rounded border space-y-3">
                <h3 className="font-semibold text-gray-900">Campaign Summary</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Campaign:</span>
                    <p className="font-semibold text-gray-900">{workflowResult.campaign_summary.campaign_name}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Enrichment Rate:</span>
                    <p className="font-semibold text-gray-900">{(workflowResult.campaign_summary.enrichment_rate * 100).toFixed(1)}%</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Email Gen Rate:</span>
                    <p className="font-semibold text-gray-900">{(workflowResult.campaign_summary.email_generation_rate * 100).toFixed(1)}%</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Estimated ROI:</span>
                    <p className="font-semibold text-gray-900">{(workflowResult.campaign_summary.estimated_roi * 100).toFixed(1)}%</p>
                  </div>
                </div>
              </div>
            )}

            {workflowResult.enriched_leads_with_emails && workflowResult.enriched_leads_with_emails.length > 0 && (
              <div className="mt-4">
                <h3 className="font-semibold text-gray-900 mb-3">Enriched Leads & Generated Emails</h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {workflowResult.enriched_leads_with_emails.map((lead, idx) => (
                    <Card key={idx} className="p-3 cursor-pointer hover:bg-gray-50" onClick={() => setSelectedLead(lead)}>
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 text-sm">
                            {lead.original_data?.first_name} {lead.original_data?.last_name}
                          </p>
                          <p className="text-xs text-gray-600">{lead.original_data?.company}</p>
                          <p className="text-xs text-gray-500 mt-1">{lead.enriched_data?.job_title}</p>
                        </div>
                        <StatusBadge status={lead.enrichment_status || 'pending'} />
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {workflowResult.errors && workflowResult.errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 p-3 rounded">
                <p className="font-semibold text-red-900 text-sm mb-2">Errors ({workflowResult.errors.length})</p>
                <ul className="text-xs text-red-800 space-y-1">
                  {workflowResult.errors.map((err, idx) => (
                    <li key={idx} className="flex gap-2">
                      <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                      {err}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Button
              onClick={() => setWorkflowResult(null)}
              variant="outline"
              className="w-full mt-4"
            >
              Start New Campaign
            </Button>
          </CardContent>
        </Card>

        {selectedLead && (
          <Dialog open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
            <DialogContent className="max-w-2xl max-h-screen overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {selectedLead.original_data?.first_name} {selectedLead.original_data?.last_name}
                </DialogTitle>
                <DialogDescription>{selectedLead.original_data?.company}</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                {/* Enriched Data */}
                {selectedLead.enriched_data && (
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded">
                    <h3 className="font-semibold text-gray-900 mb-3">Enriched Information</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-gray-600 text-xs">Job Title</p>
                        <p className="font-semibold text-gray-900">{selectedLead.enriched_data.job_title}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-xs">Seniority</p>
                        <p className="font-semibold text-gray-900">{selectedLead.enriched_data.seniority_level}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-xs">Company Size</p>
                        <p className="font-semibold text-gray-900">{selectedLead.enriched_data.company_size}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-xs">Industry</p>
                        <p className="font-semibold text-gray-900">{selectedLead.enriched_data.industry}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-xs">Phone</p>
                        <p className="font-semibold text-gray-900">{selectedLead.enriched_data.phone || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-gray-600 text-xs">Direct Email</p>
                        <p className="font-semibold text-blue-600 text-sm">{selectedLead.enriched_data.direct_email}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-gray-600 text-xs">Department</p>
                        <p className="font-semibold text-gray-900">{selectedLead.enriched_data.department}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-gray-600 text-xs">Recent News</p>
                        <p className="font-semibold text-gray-900 text-sm">{selectedLead.enriched_data.recent_news}</p>
                      </div>
                      {selectedLead.enriched_data.linkedin_profile && (
                        <div className="col-span-2">
                          <p className="text-gray-600 text-xs">LinkedIn</p>
                          <a href={selectedLead.enriched_data.linkedin_profile} target="_blank" rel="noopener noreferrer" className="text-blue-600 text-sm hover:underline font-semibold">
                            View Profile
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Generated Email */}
                {selectedLead.generated_email && (
                  <div className="bg-purple-50 border border-purple-200 p-4 rounded">
                    <h3 className="font-semibold text-gray-900 mb-3">Generated Email</h3>
                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-gray-600 text-xs font-semibold">SUBJECT LINE</p>
                        {Array.isArray(selectedLead.generated_email.subject_line) ? (
                          <div className="space-y-1 mt-1">
                            {selectedLead.generated_email.subject_line.map((subj: string, i: number) => (
                              <p key={i} className="text-gray-900 pl-2 border-l-2 border-purple-300">{subj}</p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-gray-900 mt-1">{selectedLead.generated_email.subject_line}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-gray-600 text-xs font-semibold">BODY</p>
                        <p className="text-gray-900 mt-2 whitespace-pre-wrap">{selectedLead.generated_email.body}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-gray-600 text-xs">Tone</p>
                          <p className="font-semibold text-gray-900">{selectedLead.generated_email.tone}</p>
                        </div>
                        <div>
                          <p className="text-gray-600 text-xs">Personalization Score</p>
                          <p className="font-semibold text-gray-900">{(selectedLead.generated_email.personalization_score * 100).toFixed(0)}%</p>
                        </div>
                      </div>
                      {selectedLead.generated_email.key_personalization_elements && (
                        <div>
                          <p className="text-gray-600 text-xs font-semibold">KEY ELEMENTS</p>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {selectedLead.generated_email.key_personalization_elements.map((el: string, i: number) => (
                              <Badge key={i} variant="secondary">{el}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Send Status */}
                {selectedLead.send_status && (
                  <div className="bg-green-50 border border-green-200 p-4 rounded">
                    <h3 className="font-semibold text-gray-900 mb-3">Send Status</h3>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-gray-600 text-xs">Status</p>
                        <StatusBadge status={selectedLead.send_status} />
                      </div>
                      {selectedLead.gmail_message_id && (
                        <div>
                          <p className="text-gray-600 text-xs">Message ID</p>
                          <p className="font-mono text-xs text-gray-900">{selectedLead.gmail_message_id.substring(0, 20)}...</p>
                        </div>
                      )}
                      {selectedLead.sent_timestamp && (
                        <div>
                          <p className="text-gray-600 text-xs">Sent At</p>
                          <p className="text-gray-900 text-sm">{new Date(selectedLead.sent_timestamp).toLocaleString()}</p>
                        </div>
                      )}
                      {selectedLead.error_message && (
                        <div className="col-span-2 text-red-700">
                          <p className="text-gray-600 text-xs">Error</p>
                          <p className="text-sm">{selectedLead.error_message}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Campaign Details</CardTitle>
          <CardDescription>Enter campaign information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              placeholder="Campaign Name"
              value={campaignName}
              onChange={(e) => setCampaignName(e.target.value)}
              disabled={isProcessing}
              className="border-gray-300"
            />
            <Input
              placeholder="Campaign ID"
              value={campaignId}
              onChange={(e) => setCampaignId(e.target.value)}
              disabled={isProcessing}
              className="border-gray-300"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upload Leads</CardTitle>
          <CardDescription>Paste CSV data (columns: first_name, last_name, email, company, title)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="first_name,last_name,email,company,title&#10;John,Doe,john@example.com,TechCorp,Sales Manager&#10;Jane,Smith,jane@example.com,CloudSys,VP Engineering"
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            disabled={isProcessing}
            rows={8}
            className="font-mono border-gray-300"
          />
          <Button onClick={parseCsv} variant="outline" disabled={isProcessing} className="w-full">
            Parse CSV
          </Button>
        </CardContent>
      </Card>

      {leads.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Parsed Leads ({leads.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 max-h-48 overflow-y-auto bg-gray-50 p-3 rounded">
              {leads.map((lead) => (
                <div key={lead.id} className="p-2 bg-white rounded text-sm border border-gray-200">
                  <p className="font-semibold text-gray-900">{lead.first_name} {lead.last_name}</p>
                  <p className="text-xs text-gray-600">{lead.email}</p>
                  <p className="text-xs text-gray-600">{lead.company} {lead.title ? `- ${lead.title}` : ''}</p>
                </div>
              ))}
            </div>
            <Button
              onClick={handleProcessLeads}
              disabled={isProcessing || leads.length === 0}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isProcessing ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Processing Workflow...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Start SDR Workflow
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Campaign management component
function CampaignsTab() {
  const [campaigns, setCampaigns] = useState<any[]>([
    {
      id: 'camp_001',
      name: 'Tech Industry Outreach Q4',
      leads_count: 150,
      status: 'active',
      enriched: 145,
      sent: 128,
      opens: 42,
      click_rate: '28%'
    }
  ])
  const [selectedCampaign, setSelectedCampaign] = useState<any>(null)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Active Campaigns</CardTitle>
          <CardDescription>Manage and monitor your SDR campaigns</CardDescription>
        </CardHeader>
        <CardContent>
          {campaigns.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Mail className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No campaigns yet. Start by uploading leads in the Leads tab.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {campaigns.map((campaign) => (
                <Card
                  key={campaign.id}
                  className="p-4 cursor-pointer hover:bg-gray-50 transition-colors border-gray-200"
                  onClick={() => setSelectedCampaign(campaign)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-gray-900">{campaign.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{campaign.leads_count} total leads</p>
                    </div>
                    <StatusBadge status={campaign.status} />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedCampaign && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-gray-900">{selectedCampaign.name}</CardTitle>
            <CardDescription>{selectedCampaign.leads_count} leads in campaign</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-white rounded border border-gray-200">
                <p className="text-xs text-gray-600 font-semibold">LEADS ENRICHED</p>
                <p className="text-2xl font-bold text-blue-600 mt-1">{selectedCampaign.enriched}</p>
                <p className="text-xs text-gray-600 mt-1">{((selectedCampaign.enriched / selectedCampaign.leads_count) * 100).toFixed(0)}% rate</p>
              </div>
              <div className="p-4 bg-white rounded border border-gray-200">
                <p className="text-xs text-gray-600 font-semibold">EMAILS SENT</p>
                <p className="text-2xl font-bold text-green-600 mt-1">{selectedCampaign.sent}</p>
                <p className="text-xs text-gray-600 mt-1">{((selectedCampaign.sent / selectedCampaign.leads_count) * 100).toFixed(0)}% rate</p>
              </div>
              <div className="p-4 bg-white rounded border border-gray-200">
                <p className="text-xs text-gray-600 font-semibold">OPENS</p>
                <p className="text-2xl font-bold text-purple-600 mt-1">{selectedCampaign.opens}</p>
                <p className="text-xs text-gray-600 mt-1">{((selectedCampaign.opens / selectedCampaign.sent) * 100).toFixed(0)}% of sent</p>
              </div>
              <div className="p-4 bg-white rounded border border-gray-200">
                <p className="text-xs text-gray-600 font-semibold">CLICK RATE</p>
                <p className="text-2xl font-bold text-orange-600 mt-1">{selectedCampaign.click_rate}</p>
                <p className="text-xs text-gray-600 mt-1">Engagement metric</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Analytics and reporting component
function AnalyticsTab() {
  const [stats] = useState({
    total_leads: 1250,
    enrichment_rate: 0.96,
    email_generation_rate: 0.94,
    send_rate: 0.87,
    estimated_roi: 0.342,
  })

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Users className="w-8 h-8 text-blue-600 mb-2" />
              <p className="text-xs text-gray-600 font-semibold">TOTAL LEADS</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total_leads}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <CheckCircle2 className="w-8 h-8 text-green-600 mb-2" />
              <p className="text-xs text-gray-600 font-semibold">ENRICHMENT</p>
              <p className="text-2xl font-bold text-gray-900">{(stats.enrichment_rate * 100).toFixed(0)}%</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Mail className="w-8 h-8 text-purple-600 mb-2" />
              <p className="text-xs text-gray-600 font-semibold">EMAIL GEN</p>
              <p className="text-2xl font-bold text-gray-900">{(stats.email_generation_rate * 100).toFixed(0)}%</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <Send className="w-8 h-8 text-orange-600 mb-2" />
              <p className="text-xs text-gray-600 font-semibold">SEND RATE</p>
              <p className="text-2xl font-bold text-gray-900">{(stats.send_rate * 100).toFixed(0)}%</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <TrendingUp className="w-8 h-8 text-red-600 mb-2" />
              <p className="text-xs text-gray-600 font-semibold">EST. ROI</p>
              <p className="text-2xl font-bold text-gray-900">{(stats.estimated_roi * 100).toFixed(1)}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Performance Metrics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-semibold text-gray-900">Lead Enrichment Rate</span>
              <span className="text-sm font-semibold text-gray-900">{(stats.enrichment_rate * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div className="bg-blue-600 h-3 rounded-full" style={{ width: `${stats.enrichment_rate * 100}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-semibold text-gray-900">Email Generation Success</span>
              <span className="text-sm font-semibold text-gray-900">{(stats.email_generation_rate * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div className="bg-green-600 h-3 rounded-full" style={{ width: `${stats.email_generation_rate * 100}%` }} />
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <span className="text-sm font-semibold text-gray-900">Email Send Success</span>
              <span className="text-sm font-semibold text-gray-900">{(stats.send_rate * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div className="bg-purple-600 h-3 rounded-full" style={{ width: `${stats.send_rate * 100}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Campaign Insights</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="p-3 bg-blue-50 border border-blue-200 rounded">
            <p className="font-semibold text-gray-900">Highest Engagement Industry</p>
            <p className="text-gray-700">SaaS & Cloud Technology (4.2% open rate)</p>
          </div>
          <div className="p-3 bg-green-50 border border-green-200 rounded">
            <p className="font-semibold text-gray-900">Best Performing Subject Line</p>
            <p className="text-gray-700">Personalized titles with company name (34% open rate)</p>
          </div>
          <div className="p-3 bg-purple-50 border border-purple-200 rounded">
            <p className="font-semibold text-gray-900">Optimal Send Time</p>
            <p className="text-gray-700">Tuesday-Thursday, 9-11 AM recipient timezone</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Reports</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button variant="outline" className="gap-2 justify-start">
            <Download className="w-4 h-4" />
            Export Campaign Data (CSV)
          </Button>
          <Button variant="outline" className="gap-2 justify-start">
            <Download className="w-4 h-4" />
            Export Performance Report (PDF)
          </Button>
          <Button variant="outline" className="gap-2 justify-start">
            <Download className="w-4 h-4" />
            Export Lead Details (Excel)
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

// Main app component
export default function SDRApp() {
  const [activeTab, setActiveTab] = useState('leads')

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">SDR Coordinator</h1>
              <p className="text-sm text-gray-600">Lead enrichment & email campaign orchestration</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 bg-white border border-gray-200 mb-6">
            <TabsTrigger value="leads" className="gap-2 data-[state=active]:bg-blue-50">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Leads</span>
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="gap-2 data-[state=active]:bg-blue-50">
              <Mail className="w-4 h-4" />
              <span className="hidden sm:inline">Campaigns</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2 data-[state=active]:bg-blue-50">
              <TrendingUp className="w-4 h-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="leads" className="mt-0">
            <LeadUploadSection />
          </TabsContent>

          <TabsContent value="campaigns" className="mt-0">
            <CampaignsTab />
          </TabsContent>

          <TabsContent value="analytics" className="mt-0">
            <AnalyticsTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
