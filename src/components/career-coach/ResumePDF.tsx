import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import type { ResumeData } from '../../types/resume';

// 1. Classic Styles (Original)
const classicStyles = StyleSheet.create({
  page: { flexDirection: 'column', backgroundColor: '#FFFFFF', padding: 40, fontFamily: 'Helvetica' },
  header: { marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#CCCCCC', paddingBottom: 10 },
  name: { fontSize: 24, fontWeight: 'bold', marginBottom: 4, color: '#111111' },
  contact: { fontSize: 10, color: '#444444', marginBottom: 2 },
  section: { marginBottom: 15 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#222222', borderBottomWidth: 1, borderBottomColor: '#EEEEEE', paddingBottom: 4, marginBottom: 8, textTransform: 'uppercase' },
  text: { fontSize: 10, color: '#333333', lineHeight: 1.5 },
  bold: { fontWeight: 'bold' },
  experienceItem: { marginBottom: 10 },
  experienceHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 },
  company: { fontSize: 11, fontWeight: 'bold' },
  date: { fontSize: 10, color: '#666666' },
  role: { fontSize: 10, fontStyle: 'italic', marginBottom: 4 },
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  skillText: { fontSize: 10, color: '#333333' }
});

// 2. Modern Styles (Color accents, sleek)
const modernStyles = StyleSheet.create({
  page: { flexDirection: 'column', backgroundColor: '#FFFFFF', padding: 0, fontFamily: 'Helvetica' },
  mainContainer: { padding: 40 },
  headerContainer: { backgroundColor: '#1A4BFF', padding: 40, color: '#FFFFFF' },
  name: { fontSize: 28, fontWeight: 'bold', marginBottom: 8, color: '#FFFFFF' },
  contactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 5 },
  contact: { fontSize: 10, color: '#E0E7FF' },
  section: { marginBottom: 18 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#1A4BFF', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1 },
  text: { fontSize: 10, color: '#475569', lineHeight: 1.6 },
  experienceItem: { marginBottom: 12, paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: '#E2E8F0' },
  experienceHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  company: { fontSize: 12, fontWeight: 'bold', color: '#1E293B' },
  date: { fontSize: 10, color: '#1A4BFF', fontWeight: 'bold' },
  role: { fontSize: 10, fontStyle: 'italic', color: '#64748B', marginBottom: 6 },
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skillBadge: { backgroundColor: '#F1F5F9', padding: '4 8', borderRadius: 4, marginBottom: 4 },
  skillText: { fontSize: 9, color: '#334155', fontWeight: 'bold' }
});

// 3. Minimalist Styles (Spacious, elegant, light)
const minimalistStyles = StyleSheet.create({
  page: { flexDirection: 'column', backgroundColor: '#FAFAFA', padding: 50, fontFamily: 'Helvetica' },
  header: { marginBottom: 30, alignItems: 'center' },
  name: { fontSize: 22, fontWeight: 'normal', letterSpacing: 2, marginBottom: 10, color: '#27272A', textTransform: 'uppercase' },
  contact: { fontSize: 9, color: '#71717A', marginBottom: 3, letterSpacing: 0.5 },
  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#27272A', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1.5 },
  text: { fontSize: 9, color: '#52525B', lineHeight: 1.8 },
  experienceItem: { marginBottom: 15 },
  experienceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 2 },
  company: { fontSize: 10, fontWeight: 'bold', color: '#27272A' },
  date: { fontSize: 9, color: '#A1A1AA' },
  role: { fontSize: 10, color: '#71717A', marginBottom: 5 },
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  skillText: { fontSize: 9, color: '#52525B' }
});

export function ResumePDF({ data, template = 'classic' }: { data: ResumeData, template?: 'classic' | 'modern' | 'minimalist' }) {
  
  const getStyles = () => {
    switch (template) {
      case 'modern': return modernStyles;
      case 'minimalist': return minimalistStyles;
      case 'classic':
      default: return classicStyles;
    }
  };

  const styles = getStyles();

  // Helper renderer for Modern template header
  const renderModernHeader = () => {
    const s = styles as any;
    return (
      <View style={s.headerContainer}>
        <Text style={s.name}>{data.personalInfo.fullName || 'Your Name'}</Text>
        <View style={s.contactRow}>
          {[data.personalInfo.email, data.personalInfo.phone, data.personalInfo.address].filter(Boolean).map((item, i) => (
            <Text key={`c1-${i}`} style={s.contact}>{item}</Text>
          ))}
        </View>
        <View style={s.contactRow}>
          {[data.personalInfo.linkedIn, data.personalInfo.github, data.personalInfo.portfolio].filter(Boolean).map((item, i) => (
            <Text key={`c2-${i}`} style={s.contact}>{item}</Text>
          ))}
        </View>
      </View>
    );
  };

  // Helper renderer for Classic/Minimalist header
  const renderStandardHeader = () => {
    const s = styles as any;
    return (
      <View style={s.header}>
        <Text style={s.name}>{data.personalInfo.fullName || 'Your Name'}</Text>
        <Text style={s.contact}>
          {[data.personalInfo.email, data.personalInfo.phone, data.personalInfo.address].filter(Boolean).join(' | ')}
        </Text>
        <Text style={s.contact}>
          {[data.personalInfo.linkedIn, data.personalInfo.github, data.personalInfo.portfolio].filter(Boolean).join(' | ')}
        </Text>
      </View>
    );
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {template === 'modern' ? renderModernHeader() : renderStandardHeader()}

        <View style={template === 'modern' ? (styles as any).mainContainer : {}}>
          {/* Summary */}
          {data.professionalSummary && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Professional Summary</Text>
              <Text style={styles.text}>{data.professionalSummary}</Text>
            </View>
          )}

          {/* Experience */}
          {data.experience && data.experience.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Work Experience</Text>
              {data.experience.map((exp, index) => (
                <View key={index} style={styles.experienceItem}>
                  <View style={styles.experienceHeader}>
                    <Text style={styles.company}>{exp.company}</Text>
                    <Text style={styles.date}>{exp.startDate} - {exp.endDate}</Text>
                  </View>
                  <Text style={styles.role}>{exp.role}</Text>
                  <Text style={styles.text}>{exp.description}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Education */}
          {data.education && data.education.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Education</Text>
              {data.education.map((edu, index) => (
                <View key={index} style={styles.experienceItem}>
                  <View style={styles.experienceHeader}>
                    <Text style={styles.company}>{edu.institution}</Text>
                    <Text style={styles.date}>{edu.year}</Text>
                  </View>
                  <Text style={styles.text}>{edu.degree}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Projects */}
          {data.projects && data.projects.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Projects</Text>
              {data.projects.map((proj, index) => (
                <View key={index} style={styles.experienceItem}>
                  <View style={styles.experienceHeader}>
                    <Text style={styles.company}>{proj.title}</Text>
                  </View>
                  {proj.link && <Text style={styles.contact}>{proj.link}</Text>}
                  <Text style={styles.text}>{proj.description}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Skills */}
          {data.skills && data.skills.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Skills</Text>
              <View style={styles.skillsGrid}>
                {template === 'modern' ? (
                  data.skills.map((skill, idx) => (
                    <View key={idx} style={(styles as any).skillBadge}>
                      <Text style={styles.skillText}>{skill}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.skillText}>{data.skills.join(', ')}</Text>
                )}
              </View>
            </View>
          )}

          {/* Certifications */}
          {data.certifications && data.certifications.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Certifications</Text>
              <Text style={styles.text}>{data.certifications.join(', ')}</Text>
            </View>
          )}
        </View>
      </Page>
    </Document>
  );
}
