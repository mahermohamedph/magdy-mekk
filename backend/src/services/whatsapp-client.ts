import axios from 'axios';

const WHATSAPP_SERVICE_URL = process.env.WHATSAPP_SERVICE_URL || 'http://localhost:4001';

export class WhatsAppService {
  /**
   * Get WhatsApp session status
   */
  static async getStatus() {
    try {
      const response = await axios.get(`${WHATSAPP_SERVICE_URL}/session/status`);
      return response.data;
    } catch (error) {
      console.error('Failed to get WhatsApp status:', error);
      return null;
    }
  }

  /**
   * Get QR code for authentication
   */
  static async getQRCode() {
    try {
      const response = await axios.get(`${WHATSAPP_SERVICE_URL}/session/qr`);
      return response.data;
    } catch (error) {
      console.error('Failed to get QR code:', error);
      return null;
    }
  }

  /**
   * Send a text message
   */
  static async sendMessage(to: string, message: string, sendNow: boolean = true) {
    try {
      const response = await axios.post(`${WHATSAPP_SERVICE_URL}/message/send`, {
        to,
        message,
        sendNow,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to send WhatsApp message:', error);
      throw error;
    }
  }

  /**
   * Send a templated message
   */
  static async sendTemplate(to: string, templateName: string, variables: Record<string, any>, sendNow: boolean = true) {
    try {
      const response = await axios.post(`${WHATSAPP_SERVICE_URL}/message/send-template`, {
        to,
        templateName,
        variables,
        sendNow,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to send WhatsApp template:', error);
      throw error;
    }
  }

  /**
   * Send booking receipt PDF
   */
  static async sendReceipt(to: string, receiptData: any, sendNow: boolean = true) {
    try {
      const response = await axios.post(`${WHATSAPP_SERVICE_URL}/message/send-receipt`, {
        to,
        receiptData,
        sendNow,
      });
      return response.data;
    } catch (error) {
      console.error('Failed to send WhatsApp receipt:', error);
      throw error;
    }
  }

  /**
   * Get message queue statistics
   */
  static async getQueueStats() {
    try {
      const response = await axios.get(`${WHATSAPP_SERVICE_URL}/message/queue/stats`);
      return response.data;
    } catch (error) {
      console.error('Failed to get queue stats:', error);
      return null;
    }
  }

  /**
   * List all templates
   */
  static async listTemplates() {
    try {
      const response = await axios.get(`${WHATSAPP_SERVICE_URL}/template/list`);
      return response.data;
    } catch (error) {
      console.error('Failed to list templates:', error);
      return null;
    }
  }

  /**
   * Restart WhatsApp client
   */
  static async restart() {
    try {
      const response = await axios.post(`${WHATSAPP_SERVICE_URL}/session/restart`);
      return response.data;
    } catch (error) {
      console.error('Failed to restart WhatsApp client:', error);
      throw error;
    }
  }
}

