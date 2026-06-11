const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";

export interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
  token?: string;
  user?: any;
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;
  private user: any = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("authToken");
      const userStr = localStorage.getItem("currentUser");
      this.user = userStr ? JSON.parse(userStr) : null;
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== "undefined") {
      localStorage.setItem("authToken", token);
    }
  }

  setUser(user: any) {
    this.user = user;
    if (typeof window !== "undefined") {
      localStorage.setItem("currentUser", JSON.stringify(user));
    }
  }

  getUser() {
    if (this.user) return this.user;
    if (typeof window !== "undefined") {
      const userStr = localStorage.getItem("currentUser");
      return userStr ? JSON.parse(userStr) : null;
    }
    return null;
  }

  clearToken() {
    this.token = null;
    this.user = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("authToken");
      localStorage.removeItem("currentUser");
    }
  }

  private getHeaders(): HeadersInit {
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };
    const token = this.token || (typeof window !== "undefined" ? localStorage.getItem("authToken") : null);
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  async request<T = any>(
    endpoint: string,
    method: "GET" | "POST" | "PUT" | "DELETE" = "GET",
    data?: any,
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const options: RequestInit = {
      method,
      headers: this.getHeaders(),
    };

    if (data && (method === "POST" || method === "PUT")) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `API error: ${response.status}`);
    }

    return response.json();
  }

  // Auth endpoints
  async register(email: string, password: string, name: string) {
    const response = await this.request("/auth/register", "POST", { email, password, name });
    if (response.token) {
      this.setToken(response.token);
      this.setUser(response.user || { email, name });
    }
    return response;
  }

  async login(email: string, password: string) {
    const response = await this.request("/auth/login", "POST", { email, password });
    if (response.token) {
      this.setToken(response.token);
      this.setUser(response.user || { email });
    }
    return response;
  }

  async getProfile() {
    const response = await this.request("/auth/profile", "GET");
    if (response.user || response.data) {
      this.setUser(response.user || response.data);
    }
    return response;
  }

  async updateProfile(data: { name?: string; experienceYears?: number; targetRole?: string }) {
    const response = await this.request("/auth/profile", "PUT", data);
    if (response.user || response.data) {
      this.setUser(response.user || response.data);
    }
    return response;
  }

  // Interview endpoints
  async createInterview(data: any) {
    return this.request("/interviews", "POST", data);
  }

  async getInterviews() {
    return this.request("/interviews", "GET");
  }

  async getInterview(id: string) {
    return this.request(`/interviews/${id}`, "GET");
  }

  async updateInterview(id: string, data: any) {
    return this.request(`/interviews/${id}`, "PUT", data);
  }

  async deleteInterview(id: string) {
    return this.request(`/interviews/${id}`, "DELETE");
  }

  async startInterview(id: string) {
    return this.request(`/interviews/${id}/start`, "POST");
  }

  async completeInterview(id: string) {
    return this.request(`/interviews/${id}/complete`, "POST");
  }

  async getRoles() {
    return this.request("/interviews/config/roles", "GET");
  }

  async getInterviewers() {
    return this.request("/interviews/config/interviewers", "GET");
  }

  // Questions endpoints
  async getQuestions(role: string, difficulty: string) {
    const params = new URLSearchParams({ role, difficulty });
    return this.request(`/questions?${params}`, "GET");
  }

  async getRandomQuestions(role: string, difficulty: string, count: number = 8) {
    const params = new URLSearchParams({ role, difficulty, count: count.toString() });
    return this.request(`/questions/random?${params}`, "GET");
  }

  async getQuestion(id: string) {
    return this.request(`/questions/${id}`, "GET");
  }

  // Responses endpoints
  async submitResponse(data: any) {
    return this.request("/responses", "POST", data);
  }

  async getInterviewResponses(interviewId: string) {
    return this.request(`/responses/interview/${interviewId}`, "GET");
  }

  async getResponse(id: string) {
    return this.request(`/responses/${id}`, "GET");
  }

  // Sessions endpoints
  async createSession(data: any) {
    return this.request("/sessions", "POST", data);
  }

  async getSessions() {
    return this.request("/sessions", "GET");
  }

  async getSession(id: string) {
    return this.request(`/sessions/${id}`, "GET");
  }

  // AI endpoints
  async evaluateAnswer(question: string, answer: string, questionId?: string) {
    return this.request("/ai/evaluate", "POST", { question, answer, questionId });
  }

  async switchAIProvider(provider: string) {
    return this.request("/ai/switch-provider", "POST", { provider });
  }

  async getAIProviders() {
    return this.request("/ai/providers", "POST");
  }

  // Google OAuth endpoint
  async googleLogin(googleToken: string) {
    const response = await this.request("/auth/google/token", "POST", {
      token: googleToken,
    });
    if (response.token) {
      this.setToken(response.token);
      this.setUser(response.user || { email: response.email });
    }
    return response;
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
