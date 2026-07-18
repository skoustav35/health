import React from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { UnifiedReportDocument } from '@/types';
import { formatTimestamp } from '@/lib/timestamps';
import { toPercent } from '@/lib/normalize-report';

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Helvetica',
    fontSize: 10,
    color: '#000000',
    paddingBottom: 80,
  },
  header: {
    marginBottom: 20,
    borderBottom: '2px solid #000',
    paddingBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  logoPlaceholder: {
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Helvetica-Bold',
  },
  clinicName: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    marginTop: 4,
  },
  metaText: {
    fontSize: 8,
    color: '#333333',
    textAlign: 'right',
    marginTop: 2,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 20,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    fontSize: 7,
    color: '#555555',
    textAlign: 'justify',
    borderTop: '1px solid #CCCCCC',
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    backgroundColor: '#F0F0F0',
    padding: 4,
    marginBottom: 8,
    marginTop: 12,
    border: '1px solid #000',
  },
  gridContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  gridCol: {
    width: '48%',
  },
  box: {
    border: '1px solid #000',
    padding: 8,
    marginBottom: 8,
  },
  boxTitle: {
    fontFamily: 'Helvetica-Bold',
    borderBottom: '1px solid #000',
    paddingBottom: 4,
    marginBottom: 4,
    fontSize: 11,
  },
  textSmall: {
    fontSize: 9,
    marginBottom: 2,
    lineHeight: 1.4,
  },
  bold: {
    fontFamily: 'Helvetica-Bold',
  }
});

interface Props {
  report: UnifiedReportDocument;
  clinicName: string;
  doctorName: string;
}

export const ClinicalReportPDF = ({ report, clinicName, doctorName }: Props) => {
  const dateStr = formatTimestamp(report.timestamp, 'Pending');

  const diagnoses = (report.diagnosticData?.currentDiagnoses ?? []).map(d => ({
    ...d,
    _prob: toPercent(d.probability),
    _conf: toPercent(d.confidenceScore),
  }));

  const complications = (report.diagnosticData?.futureComplications ?? []).map(c => ({
    ...c,
    _prob: toPercent(c.prognosticProbability),
    _conf: toPercent(c.prognosticConfidence),
  }));

  const scans = report.diagnosticData?.essentialNeededScans ?? [];

  const clinicAssessment = report.clinicData?.clinicalAssessment;
  const clinicConf = clinicAssessment ? toPercent(clinicAssessment.globalConfidenceScore) : 0;
  const interventions = (report.clinicData?.therapeuticInterventions ?? []).map(t => ({
    ...t,
    _conf: toPercent(t.confidenceScore),
  }));

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.logoPlaceholder}>+ MEDISCAN AI</Text>
            <Text style={styles.clinicName}>{clinicName}</Text>
          </View>
          <View>
            <Text style={styles.metaText}>Doc ID: {report.reportId}</Text>
            <Text style={styles.metaText}>Date: {dateStr}</Text>
            <Text style={styles.metaText}>Attending: {doctorName}</Text>
          </View>
        </View>

        <Text style={styles.title}>
          {report.reportType === 'LAB_DIAGNOSTIC' ? 'AI-Assisted Diagnostic Evaluation' : 
           report.reportType === 'CLINIC_VISIT' ? 'Virtual Clinic Treatment Plan' : 'Clinical SOAP Export'}
        </Text>

        {report.reportType === 'LAB_DIAGNOSTIC' && report.diagnosticData && (
          <View style={styles.gridContainer}>
            <View style={styles.gridCol}>
              <View style={styles.box}>
                <Text style={styles.boxTitle}>Current Diagnoses</Text>
                {diagnoses.map((d, i) => (
                  <View key={i} style={{ marginBottom: 8 }}>
                    <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10 }}>{d.condition}</Text>
                    <Text style={styles.textSmall}>Probability: {String(d._prob)}% | Conf: {String(d._conf)}%</Text>
                    {(d.saferMedicationSuggestions ?? []).length > 0 && (
                      <View style={{ marginTop: 2, paddingLeft: 6, borderLeft: '2px solid #666' }}>
                        <Text style={{ fontSize: 8, fontFamily: 'Helvetica-Bold' }}>Safer Meds:</Text>
                        {(d.saferMedicationSuggestions ?? []).map((m, j) => (
                          <Text key={j} style={{ fontSize: 8 }}>• {m.name}: {m.reason}</Text>
                        ))}
                      </View>
                    )}
                  </View>
                ))}
              </View>
            </View>
            
            <View style={styles.gridCol}>
              <View style={styles.box}>
                <Text style={styles.boxTitle}>5-Year Longitudinal Complications</Text>
                {complications.map((c, i) => (
                  <View key={i} style={{ marginBottom: 6 }}>
                    <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10 }}>{c.complication} ({c.timeframe})</Text>
                    <Text style={styles.textSmall}>Prob: {String(c._prob)}% | Preventative: {c.preventativeMeasures}</Text>
                  </View>
                ))}
              </View>
              
              <View style={styles.box}>
                <Text style={styles.boxTitle}>Essential Needed Scans</Text>
                {scans.map((s, i) => (
                  <View key={i} style={{ marginBottom: 4 }}>
                    <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10 }}>{s.testName} [{s.urgency}]</Text>
                    <Text style={styles.textSmall}>{s.rationale}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}

        {report.reportType === 'CLINIC_VISIT' && report.clinicData && (
          <View>
            <Text style={styles.sectionTitle}>Clinical Assessment Summary</Text>
            <View style={styles.box}>
              <Text style={{ fontFamily: 'Helvetica-Bold', marginBottom: 4 }}>Primary Etiology: {clinicAssessment?.suspectedPrimaryEtiology}</Text>
              <Text style={styles.textSmall}>Confidence: {String(clinicConf)}%</Text>
              <Text style={styles.textSmall}>{clinicAssessment?.summary}</Text>
            </View>

            <Text style={styles.sectionTitle}>Therapeutic Interventions</Text>
            <View style={styles.box}>
              {interventions.map((t, i) => (
                <View key={i} style={{ marginBottom: 6 }}>
                  <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10 }}>{t.medicationName} — {t.regimen}</Text>
                  <Text style={styles.textSmall}>Confidence: {String(t._conf)}% | Rationale: {t.clinicalRationale}</Text>
                </View>
              ))}
            </View>

            <View style={styles.gridContainer}>
              <View style={styles.gridCol}>
                <Text style={styles.sectionTitle}>Diagnostic Requirements</Text>
                <View style={styles.box}>
                  {(report.clinicData.diagnosticRequirements ?? []).map((d, i) => (
                     <View key={i} style={{ marginBottom: 4 }}>
                       <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10 }}>{d.name} ({d.type}) - {d.urgency}</Text>
                       <Text style={styles.textSmall}>{d.rationale}</Text>
                     </View>
                  ))}
                </View>
              </View>
              <View style={styles.gridCol}>
                <Text style={styles.sectionTitle}>Specialist Referrals</Text>
                <View style={styles.box}>
                  {(report.clinicData.specialistReferrals ?? []).map((r, i) => (
                     <View key={i} style={{ marginBottom: 4 }}>
                       <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10 }}>{r.specialty} ({r.urgency})</Text>
                       <Text style={styles.textSmall}>Trigger: {r.triggerCondition}</Text>
                     </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
        )}

        {report.reportType === 'CLINICAL_CHAT' && report.chatData?.soapNote && (
          <View>
            <Text style={styles.sectionTitle}>Subjective</Text>
            <View style={styles.box}><Text style={styles.textSmall}>{report.chatData.soapNote.subjective}</Text></View>
            
            <Text style={styles.sectionTitle}>Objective</Text>
            <View style={styles.box}><Text style={styles.textSmall}>{report.chatData.soapNote.objective}</Text></View>

            <Text style={styles.sectionTitle}>Assessment</Text>
            <View style={styles.box}><Text style={styles.textSmall}>{report.chatData.soapNote.assessment}</Text></View>

            <Text style={styles.sectionTitle}>Plan</Text>
            <View style={styles.box}><Text style={styles.textSmall}>{report.chatData.soapNote.plan}</Text></View>
          </View>
        )}

        <Text style={styles.footer} fixed>
          CONFIDENTIAL CLINICAL DOCUMENT. This report was generated utilizing AI-Powered Clinical Decision Support. This is an advisory simulation, not a finalized medical diagnosis. All findings, prescriptions, and imaging orders must be independently verified, authorized, and signed by a licensed medical practitioner prior to patient execution.
        </Text>
      </Page>
    </Document>
  );
};
