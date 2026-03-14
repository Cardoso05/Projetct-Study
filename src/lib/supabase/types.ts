export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type LearningStyle = 'visual' | 'auditivo' | 'leitura' | 'pratico';
export type ContentFormat = 'resumo' | 'flashcard' | 'questionario' | 'mapa_mental' | 'podcast';
export type MaterialType = 'pdf' | 'txt' | 'srt' | 'vtt' | 'docx' | 'imagem' | 'audio' | 'video';
export type MaterialStatus = 'pendente' | 'processando' | 'concluido' | 'erro';
export type ContentType = 'resumo' | 'flashcard' | 'questionario';
export type Difficulty = 'facil' | 'medio' | 'dificil';
export type ReviewInterval = 1 | 3 | 7 | 14 | 30;

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          email: string;
          name: string | null;
          avatar_url: string | null;
          university: string | null;
          course: string | null;
          semester: number | null;
          shift: string | null;
          learning_style: LearningStyle | null;
          preferred_formats: ContentFormat[];
          study_hours: string[] | null;
          onboarding_completed: boolean;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      subjects: {
        Row: {
          id: string;
          created_at: string;
          user_id: string;
          name: string;
          color: string;
          exam_date: string | null;
        };
        Insert: Omit<Database['public']['Tables']['subjects']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['subjects']['Insert']>;
      };
      materials: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          user_id: string;
          subject_id: string | null;
          title: string;
          type: MaterialType;
          storage_path: string;
          status: MaterialStatus;
          extracted_text: string | null;
          error_message: string | null;
          metadata: Json;
        };
        Insert: Omit<Database['public']['Tables']['materials']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['materials']['Insert']>;
      };
      content_items: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          user_id: string;
          material_id: string;
          subject_id: string | null;
          type: ContentType;
          title: string;
          body: Json;
          is_edited: boolean;
        };
        Insert: Omit<Database['public']['Tables']['content_items']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['content_items']['Insert']>;
      };
      study_sessions: {
        Row: {
          id: string;
          created_at: string;
          user_id: string;
          content_item_id: string;
          card_index: number | null;
          confidence: Difficulty | null;
          correct: boolean | null;
          duration_seconds: number | null;
        };
        Insert: Omit<Database['public']['Tables']['study_sessions']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['study_sessions']['Insert']>;
      };
      review_schedules: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          user_id: string;
          content_item_id: string;
          scheduled_date: string;
          interval_days: number;
          completed: boolean;
          completed_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['review_schedules']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['review_schedules']['Insert']>;
      };
      push_subscriptions: {
        Row: {
          id: string;
          created_at: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
        };
        Insert: Omit<Database['public']['Tables']['push_subscriptions']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['push_subscriptions']['Insert']>;
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}
