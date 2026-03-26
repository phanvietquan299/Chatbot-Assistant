const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

type ListResponse<T> = T[] | { results?: T[] };

export interface SubjectItem {
  id: number;
  subject_code: string;
  subject_name: string;
}

export interface ChatSessionItem {
  id: number;
  subject: number;
  title: string;
  updated_at: string;
}

export interface ChatMessageItem {
  id: number;
  sender: "USER" | "BOT";
  content: unknown;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface ChatFlowResponse {
  reply: unknown;
  session_id?: number;
  session_title?: string;
}

class ChatAPI {
  private token: string | null;

  constructor(token: string | null = null) {
    this.token = token || localStorage.getItem("authToken");
  }

  private getHeaders() {
    return {
      "Content-Type": "application/json",
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
    };
  }

  private async parseList<T>(response: Response): Promise<T[]> {
    const data: ListResponse<T> = await response.json();
    return Array.isArray(data) ? data : data.results || [];
  }

  async getSubjects(): Promise<SubjectItem[]> {
    const response = await fetch(`${API_BASE}/subjects/manage/`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return this.parseList<SubjectItem>(response);
  }

  async getSessions(): Promise<ChatSessionItem[]> {
    const response = await fetch(`${API_BASE}/chat/sessions/`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return this.parseList<ChatSessionItem>(response);
  }

  async createSession(title: string, subjectId: number): Promise<ChatSessionItem> {
    const response = await fetch(`${API_BASE}/chat/sessions/`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ title, subject: subjectId }),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || `HTTP ${response.status}`);
    }
    return response.json();
  }

  async getMessages(sessionId: number): Promise<ChatMessageItem[]> {
    const response = await fetch(
      `${API_BASE}/chat/messages/?session_id=${sessionId}`,
      { headers: this.getHeaders() },
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return this.parseList<ChatMessageItem>(response);
  }

  async sendMessage(
    message: string,
    subjectCode: string,
    sessionId?: number,
  ): Promise<ChatFlowResponse> {
    const payload: { message: string; subject_code: string; session_id?: number } = {
      message,
      subject_code: subjectCode,
    };
    if (sessionId) {
      payload.session_id = sessionId;
    }

    const response = await fetch(`${API_BASE}/chat/handle-flow/`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(errorData || `HTTP ${response.status}`);
    }

    return response.json();
  }
}

export default ChatAPI;
