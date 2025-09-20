import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Share } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

interface PDFButtonProps {
  tasks: Array<{
    id: string;
    title: string;
    description: string;
    priority: 'high' | 'medium' | 'low';
    dueDate?: string;
    completed: boolean;
  }>;
  onExportStart?: () => void;
  onExportComplete?: (pdfPath: string) => void;
  onExportError?: (error: string) => void;
}

const PDFButton: React.FC<PDFButtonProps> = ({
  tasks,
  onExportStart,
  onExportComplete,
  onExportError,
}) => {
  const { t } = useTranslation();
  const [isExporting, setIsExporting] = useState(false);

  const generatePDF = async () => {
    try {
      setIsExporting(true);
      onExportStart?.();

      // Call backend API to generate PDF
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/export/pdf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': 'es-MX',
        },
        body: JSON.stringify({
          tasks: tasks,
          locale: 'es-MX',
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const pdfBlob = await response.blob();
      const pdfArrayBuffer = await pdfBlob.arrayBuffer();
      const pdfBase64 = btoa(String.fromCharCode(...new Uint8Array(pdfArrayBuffer)));

      // Save PDF to device
      const fileName = `lum-tasks-${Date.now()}.pdf`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, pdfBase64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      setIsExporting(false);
      onExportComplete?.(fileUri);

      // Show success and offer to share
      Alert.alert(
        t('success'),
        'PDF generado exitosamente',
        [
          {
            text: t('cancel'),
            style: 'cancel',
          },
          {
            text: 'Compartir',
            onPress: () => sharePDF(fileUri),
          },
        ]
      );

    } catch (error) {
      console.error('PDF generation failed:', error);
      setIsExporting(false);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      onExportError?.(errorMessage);
      Alert.alert(t('error'), `Error al generar PDF: ${errorMessage}`);
    }
  };

  const sharePDF = async (fileUri: string) => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Compartir PDF de Tareas',
        });
      } else {
        // Fallback to React Native Share
        await Share.share({
          url: fileUri,
          type: 'application/pdf',
        });
      }
    } catch (error) {
      console.error('Sharing failed:', error);
      Alert.alert(t('error'), 'Error al compartir el archivo');
    }
  };

  const sendViaWhatsApp = async () => {
    try {
      setIsExporting(true);
      
      // Generate PDF first
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/export/pdf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': 'es-MX',
        },
        body: JSON.stringify({
          tasks: tasks,
          locale: 'es-MX',
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Send via WhatsApp
      const whatsappResponse = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/send/whatsapp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tasks: tasks,
          message: 'Aquí tienes tus tareas generadas por LUM Copilot IA',
        }),
      });

      if (!whatsappResponse.ok) {
        throw new Error(`WhatsApp send failed: ${whatsappResponse.status}`);
      }

      setIsExporting(false);
      Alert.alert(t('success'), 'Tareas enviadas por WhatsApp exitosamente');

    } catch (error) {
      console.error('WhatsApp send failed:', error);
      setIsExporting(false);
      Alert.alert(t('error'), 'Error al enviar por WhatsApp');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.button, styles.pdfButton]}
        onPress={generatePDF}
        disabled={isExporting || tasks.length === 0}
        accessibilityLabel={t('exportToPDF')}
        accessibilityRole="button"
      >
        <Ionicons 
          name="document-text" 
          size={24} 
          color={isExporting ? '#666' : '#172026'} 
        />
        <Text style={[styles.buttonText, isExporting && styles.disabledText]}>
          {isExporting ? t('processing') : t('exportToPDF')}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.whatsappButton]}
        onPress={sendViaWhatsApp}
        disabled={isExporting || tasks.length === 0}
        accessibilityLabel={t('shareViaWhatsApp')}
        accessibilityRole="button"
      >
        <Ionicons 
          name="logo-whatsapp" 
          size={24} 
          color={isExporting ? '#666' : '#25D366'} 
        />
        <Text style={[styles.buttonText, isExporting && styles.disabledText]}>
          {isExporting ? t('processing') : t('shareViaWhatsApp')}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 140,
    justifyContent: 'center',
  },
  pdfButton: {
    backgroundColor: '#FFD700',
  },
  whatsappButton: {
    backgroundColor: '#25D366',
  },
  buttonText: {
    color: '#172026',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  disabledText: {
    color: '#666',
  },
});

export default PDFButton;
