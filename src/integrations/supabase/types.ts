export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          ip_address: string | null
          metadata: NonNullable<Json>
          session_id: string | null
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          session_id?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: NonNullable<Json>
          session_id?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_audit_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "admin_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_credentials: {
        Row: {
          created_at: string
          failed_attempts: number
          id: string
          is_active: boolean
          label: string
          last_login_at: string | null
          locked_until: string | null
          password_hash: string
          password_updated_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          failed_attempts?: number
          id?: string
          is_active?: boolean
          label?: string
          last_login_at?: string | null
          locked_until?: string | null
          password_hash: string
          password_updated_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          failed_attempts?: number
          id?: string
          is_active?: boolean
          label?: string
          last_login_at?: string | null
          locked_until?: string | null
          password_hash?: string
          password_updated_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      admin_login_attempts: {
        Row: {
          attempted_at: string
          id: string
          ip_hash: string
          success: boolean
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          id?: string
          ip_hash: string
          success?: boolean
        }
        Update: {
          attempted_at?: string
          id?: string
          ip_hash?: string
          success?: boolean
        }
        Relationships: []
      }
      admin_sessions: {
        Row: {
          created_at: string
          credential_id: string
          csrf_token: string
          expires_at: string
          id: string
          ip_address: string | null
          last_seen_at: string
          revoked_at: string | null
          token_hash: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id: string
          csrf_token: string
          expires_at: string
          id?: string
          ip_address?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          token_hash: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          credential_id?: string
          csrf_token?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          last_seen_at?: string
          revoked_at?: string | null
          token_hash?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_sessions_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "admin_credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          email: string | null
          full_name: string
          id: string
          phone: string | null
          region: string | null
        }
        ComputedFields: never
        Insert: {
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          region?: string | null
        }
        Update: {
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          region?: string | null
        }
        Relationships: []
      }
      ai_generation_requests: {
        Row: {
          actual_model: string | null
          attempt_count: number
          created_at: string
          document_id: string | null
          estimated_cost_usd: number | null
          failure_category: string | null
          fallback_used: boolean
          generation_job_id: string | null
          id: string
          input_tokens: number | null
          operation_type: string
          output_tokens: number | null
          provider: string | null
          quiz_id: string | null
          requested_model: string | null
          status: string
          total_duration_ms: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          actual_model?: string | null
          attempt_count?: number
          created_at?: string
          document_id?: string | null
          estimated_cost_usd?: number | null
          failure_category?: string | null
          fallback_used?: boolean
          generation_job_id?: string | null
          id?: string
          input_tokens?: number | null
          operation_type: string
          output_tokens?: number | null
          provider?: string | null
          quiz_id?: string | null
          requested_model?: string | null
          status: string
          total_duration_ms?: number
          user_id?: string | null
        }
        Update: {
          actual_model?: string | null
          attempt_count?: number
          created_at?: string
          document_id?: string | null
          estimated_cost_usd?: number | null
          failure_category?: string | null
          fallback_used?: boolean
          generation_job_id?: string | null
          id?: string
          input_tokens?: number | null
          operation_type?: string
          output_tokens?: number | null
          provider?: string | null
          quiz_id?: string | null
          requested_model?: string | null
          status?: string
          total_duration_ms?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_generation_requests_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_generation_requests_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage_logs: {
        Row: {
          actual_model: string
          attempt_number: number
          created_at: string
          error_category: string | null
          estimated_cost_usd: number | null
          generation_job_id: string | null
          http_status: number | null
          id: string
          input_tokens: number | null
          latency_ms: number
          operation_type: string
          output_tokens: number | null
          provider: string
          request_id: string
          requested_model: string
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          actual_model: string
          attempt_number?: number
          created_at?: string
          error_category?: string | null
          estimated_cost_usd?: number | null
          generation_job_id?: string | null
          http_status?: number | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number
          operation_type: string
          output_tokens?: number | null
          provider: string
          request_id: string
          requested_model: string
          status: string
          user_id?: string | null
        }
        Update: {
          actual_model?: string
          attempt_number?: number
          created_at?: string
          error_category?: string | null
          estimated_cost_usd?: number | null
          generation_job_id?: string | null
          http_status?: number | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number
          operation_type?: string
          output_tokens?: number | null
          provider?: string
          request_id?: string
          requested_model?: string
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_logs_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "ai_generation_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      attempt_answers: {
        Row: {
          answer: Json | null
          answered_at: string | null
          attempt_id: string
          client_revision: number
          created_at: string
          id: string
          is_flagged: boolean
          question_id: string
          time_spent_seconds: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer?: Json | null
          answered_at?: string | null
          attempt_id: string
          client_revision?: number
          created_at?: string
          id?: string
          is_flagged?: boolean
          question_id: string
          time_spent_seconds?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          answer?: Json | null
          answered_at?: string | null
          attempt_id?: string
          client_revision?: number
          created_at?: string
          id?: string
          is_flagged?: boolean
          question_id?: string
          time_spent_seconds?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attempt_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempt_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      attempt_question_snapshots: {
        Row: {
          attempt_id: string
          correct_answer: string
          created_at: string
          difficulty: string | null
          explanation: string | null
          id: string
          is_correct: boolean | null
          marks: number
          marks_awarded: number
          negative_marks: number
          options: Json | null
          order_index: number
          question_id: string | null
          question_text: string
          question_type: string
          source_info: Json | null
          time_spent_seconds: number | null
          topic_tag: string | null
          user_answer: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_id: string
          correct_answer: string
          created_at?: string
          difficulty?: string | null
          explanation?: string | null
          id?: string
          is_correct?: boolean | null
          marks?: number
          marks_awarded?: number
          negative_marks?: number
          options?: Json | null
          order_index: number
          question_id?: string | null
          question_text: string
          question_type: string
          source_info?: Json | null
          time_spent_seconds?: number | null
          topic_tag?: string | null
          user_answer?: string | null
        }
        Update: {
          attempt_id?: string
          correct_answer?: string
          created_at?: string
          difficulty?: string | null
          explanation?: string | null
          id?: string
          is_correct?: boolean | null
          marks?: number
          marks_awarded?: number
          negative_marks?: number
          options?: Json | null
          order_index?: number
          question_id?: string | null
          question_text?: string
          question_type?: string
          source_info?: Json | null
          time_spent_seconds?: number | null
          topic_tag?: string | null
          user_answer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attempt_question_snapshots_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attempt_question_snapshots_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      crops: {
        Row: {
          created_at: string | null
          crop_name: string
          description: string | null
          id: string
          image_url: string | null
          price: number
          quantity: number
          region: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          crop_name: string
          description?: string | null
          id?: string
          image_url?: string | null
          price: number
          quantity: number
          region?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          crop_name?: string
          description?: string | null
          id?: string
          image_url?: string | null
          price?: number
          quantity?: number
          region?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "crops_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      document_chunks: {
        Row: {
          char_count: number
          chunk_index: number
          chunker_version: number
          content: string
          created_at: string
          document_id: string
          id: string
          page_end: number | null
          page_start: number | null
          section_path: string[] | null
          token_estimate: number
          tsv: unknown
          user_id: string
        }
        ComputedFields: never
        Insert: {
          char_count: number
          chunk_index: number
          chunker_version?: number
          content: string
          created_at?: string
          document_id: string
          id?: string
          page_end?: number | null
          page_start?: number | null
          section_path?: string[] | null
          token_estimate: number
          tsv?: never
          user_id: string
        }
        Update: {
          char_count?: number
          chunk_index?: number
          chunker_version?: number
          content?: string
          created_at?: string
          document_id?: string
          id?: string
          page_end?: number | null
          page_start?: number | null
          section_path?: string[] | null
          token_estimate?: number
          tsv?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_chunks_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      document_jobs: {
        Row: {
          attempt_count: number
          created_at: string
          document_id: string
          finished_at: string | null
          id: string
          idempotency_key: string | null
          job_type: string
          last_error_code: string | null
          last_error_message: string | null
          max_attempts: number
          next_attempt_at: string | null
          started_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          created_at?: string
          document_id: string
          finished_at?: string | null
          id?: string
          idempotency_key?: string | null
          job_type: string
          last_error_code?: string | null
          last_error_message?: string | null
          max_attempts?: number
          next_attempt_at?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempt_count?: number
          created_at?: string
          document_id?: string
          finished_at?: string | null
          id?: string
          idempotency_key?: string | null
          job_type?: string
          last_error_code?: string | null
          last_error_message?: string | null
          max_attempts?: number
          next_attempt_at?: string | null
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_jobs_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          char_count: number
          content_hash: string | null
          content_text: string | null
          created_at: string | null
          error_code: string | null
          error_message: string | null
          file_path: string | null
          file_size: number | null
          filename: string
          id: string
          normalization_version: number
          original_filename: string | null
          page_count: number | null
          source_format: string | null
          status: Database["public"]["Enums"]["document_status"] | null
          summary: string | null
          title: string | null
          updated_at: string | null
          user_id: string
          word_count: number
        }
        ComputedFields: never
        Insert: {
          char_count?: number
          content_hash?: string | null
          content_text?: string | null
          created_at?: string | null
          error_code?: string | null
          error_message?: string | null
          file_path?: string | null
          file_size?: number | null
          filename: string
          id?: string
          normalization_version?: number
          original_filename?: string | null
          page_count?: number | null
          source_format?: string | null
          status?: Database["public"]["Enums"]["document_status"] | null
          summary?: string | null
          title?: string | null
          updated_at?: string | null
          user_id: string
          word_count?: number
        }
        Update: {
          char_count?: number
          content_hash?: string | null
          content_text?: string | null
          created_at?: string | null
          error_code?: string | null
          error_message?: string | null
          file_path?: string | null
          file_size?: number | null
          filename?: string
          id?: string
          normalization_version?: number
          original_filename?: string | null
          page_count?: number | null
          source_format?: string | null
          status?: Database["public"]["Enums"]["document_status"] | null
          summary?: string | null
          title?: string | null
          updated_at?: string | null
          user_id?: string
          word_count?: number
        }
        Relationships: []
      }
      exams: {
        Row: {
          created_at: string
          description: string | null
          icon_url: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon_url?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      knowledge_units: {
        Row: {
          chunk_id: string | null
          concepts: Json | null
          created_at: string | null
          definitions: Json | null
          difficulty: Database["public"]["Enums"]["difficulty_level"] | null
          document_id: string
          evidence_quote: string | null
          extraction_version: number
          facts: Json | null
          formulas: Json | null
          id: string
          source_page: number | null
          topic: string
        }
        ComputedFields: never
        Insert: {
          chunk_id?: string | null
          concepts?: Json | null
          created_at?: string | null
          definitions?: Json | null
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          document_id: string
          evidence_quote?: string | null
          extraction_version?: number
          facts?: Json | null
          formulas?: Json | null
          id?: string
          source_page?: number | null
          topic: string
        }
        Update: {
          chunk_id?: string | null
          concepts?: Json | null
          created_at?: string | null
          definitions?: Json | null
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          document_id?: string
          evidence_quote?: string | null
          extraction_version?: number
          facts?: Json | null
          formulas?: Json | null
          id?: string
          source_page?: number | null
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "knowledge_units_chunk_id_fkey"
            columns: ["chunk_id"]
            isOneToOne: false
            referencedRelation: "document_chunks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "knowledge_units_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          created_at: string | null
          id: string
          message: string
          receiver_id: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          message: string
          receiver_id?: string | null
          sender_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          message?: string
          receiver_id?: string | null
          sender_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          source: string | null
          subscribed_at: string
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          source?: string | null
          subscribed_at?: string
        }
        Update: {
          email?: string
          id?: string
          source?: string | null
          subscribed_at?: string
        }
        Relationships: []
      }
      paper_answers: {
        Row: {
          answered_at: string
          attempt_id: string
          created_at: string
          id: string
          is_correct: boolean
          marks_awarded: number
          question_id: string
          selected_option: string | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string
          attempt_id: string
          created_at?: string
          id?: string
          is_correct: boolean
          marks_awarded?: number
          question_id: string
          selected_option?: string | null
        }
        Update: {
          answered_at?: string
          attempt_id?: string
          created_at?: string
          id?: string
          is_correct?: boolean
          marks_awarded?: number
          question_id?: string
          selected_option?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paper_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "paper_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "paper_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "paper_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      paper_attempts: {
        Row: {
          accuracy: number
          correct_answers: number
          created_at: string
          id: string
          paper_id: string
          score: number
          skipped_answers: number
          started_at: string
          status: string
          submitted_at: string | null
          total_time_seconds: number
          updated_at: string
          user_id: string
          wrong_answers: number
        }
        ComputedFields: never
        Insert: {
          accuracy?: number
          correct_answers?: number
          created_at?: string
          id?: string
          paper_id: string
          score?: number
          skipped_answers?: number
          started_at?: string
          status?: string
          submitted_at?: string | null
          total_time_seconds?: number
          updated_at?: string
          user_id: string
          wrong_answers?: number
        }
        Update: {
          accuracy?: number
          correct_answers?: number
          created_at?: string
          id?: string
          paper_id?: string
          score?: number
          skipped_answers?: number
          started_at?: string
          status?: string
          submitted_at?: string | null
          total_time_seconds?: number
          updated_at?: string
          user_id?: string
          wrong_answers?: number
        }
        Relationships: [
          {
            foreignKeyName: "paper_attempts_paper_id_fkey"
            columns: ["paper_id"]
            isOneToOne: false
            referencedRelation: "papers"
            referencedColumns: ["id"]
          },
        ]
      }
      paper_questions: {
        Row: {
          correct_option: string
          created_at: string
          difficulty: string
          explanation: string | null
          id: string
          is_active: boolean
          marks: number
          negative_marks: number
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          paper_id: string
          question_image_url: string | null
          question_order: number
          question_text: string
          review_notes: string | null
          review_status: string
          reviewed_at: string | null
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correct_option: string
          created_at?: string
          difficulty: string
          explanation?: string | null
          id?: string
          is_active?: boolean
          marks?: number
          negative_marks?: number
          option_a: string
          option_b: string
          option_c: string
          option_d: string
          paper_id: string
          question_image_url?: string | null
          question_order: number
          question_text: string
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          subject: string
          updated_at?: string
        }
        Update: {
          correct_option?: string
          created_at?: string
          difficulty?: string
          explanation?: string | null
          id?: string
          is_active?: boolean
          marks?: number
          negative_marks?: number
          option_a?: string
          option_b?: string
          option_c?: string
          option_d?: string
          paper_id?: string
          question_image_url?: string | null
          question_order?: number
          question_text?: string
          review_notes?: string | null
          review_status?: string
          reviewed_at?: string | null
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "paper_questions_paper_id_fkey"
            columns: ["paper_id"]
            isOneToOne: false
            referencedRelation: "papers"
            referencedColumns: ["id"]
          },
        ]
      }
      papers: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number
          exam_id: string
          id: string
          instructions: Json | null
          is_active: boolean
          paper_number: number | null
          paper_type: string
          pdf_url: string | null
          published_at: string | null
          shift: string | null
          slug: string
          status: string
          title: string
          total_marks: number
          total_questions: number
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes: number
          exam_id: string
          id?: string
          instructions?: Json | null
          is_active?: boolean
          paper_number?: number | null
          paper_type: string
          pdf_url?: string | null
          published_at?: string | null
          shift?: string | null
          slug: string
          status?: string
          title: string
          total_marks: number
          total_questions: number
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number
          exam_id?: string
          id?: string
          instructions?: Json | null
          is_active?: boolean
          paper_number?: number | null
          paper_type?: string
          pdf_url?: string | null
          published_at?: string | null
          shift?: string | null
          slug?: string
          status?: string
          title?: string
          total_marks?: number
          total_questions?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "papers_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      plant_analysis: {
        Row: {
          analysis_text: string | null
          causes: string[] | null
          confidence: string | null
          created_at: string | null
          disease_name: string | null
          id: string
          image_url: string
          prevention: string[] | null
          severity: string | null
          treatment: string[] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          analysis_text?: string | null
          causes?: string[] | null
          confidence?: string | null
          created_at?: string | null
          disease_name?: string | null
          id?: string
          image_url: string
          prevention?: string[] | null
          severity?: string | null
          treatment?: string[] | null
          user_id: string
        }
        Update: {
          analysis_text?: string | null
          causes?: string[] | null
          confidence?: string | null
          created_at?: string | null
          disease_name?: string | null
          id?: string
          image_url?: string
          prevention?: string[] | null
          severity?: string | null
          treatment?: string[] | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plant_analysis_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          current_streak: number
          daily_question_goal: number
          display_name: string | null
          id: string
          last_study_date: string | null
          longest_streak: number
          preferences: NonNullable<Json>
          target_exam: string | null
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          current_streak?: number
          daily_question_goal?: number
          display_name?: string | null
          id: string
          last_study_date?: string | null
          longest_streak?: number
          preferences?: NonNullable<Json>
          target_exam?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          current_streak?: number
          daily_question_goal?: number
          display_name?: string | null
          id?: string
          last_study_date?: string | null
          longest_streak?: number
          preferences?: NonNullable<Json>
          target_exam?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      question_bookmarks: {
        Row: {
          created_at: string
          note: string | null
          question_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          question_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          question_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "question_bookmarks_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      questions: {
        Row: {
          chapter: string | null
          correct_answer: string
          created_at: string | null
          difficulty: Database["public"]["Enums"]["difficulty_level"] | null
          document_chunk_id: string | null
          evidence_quote: string | null
          exam_relevance: string | null
          explanation: string | null
          id: string
          knowledge_unit_id: string | null
          language: string
          marks: number
          negative_marks: number
          options: Json | null
          owner_user_id: string | null
          question_text: string
          question_type: Database["public"]["Enums"]["question_type"]
          source_chunk_id: string | null
          tags: string[]
          topic_tag: string | null
          validation_status: string
        }
        ComputedFields: never
        Insert: {
          chapter?: string | null
          correct_answer: string
          created_at?: string | null
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          document_chunk_id?: string | null
          evidence_quote?: string | null
          exam_relevance?: string | null
          explanation?: string | null
          id?: string
          knowledge_unit_id?: string | null
          language?: string
          marks?: number
          negative_marks?: number
          options?: Json | null
          owner_user_id?: string | null
          question_text: string
          question_type: Database["public"]["Enums"]["question_type"]
          source_chunk_id?: string | null
          tags?: string[]
          topic_tag?: string | null
          validation_status?: string
        }
        Update: {
          chapter?: string | null
          correct_answer?: string
          created_at?: string | null
          difficulty?: Database["public"]["Enums"]["difficulty_level"] | null
          document_chunk_id?: string | null
          evidence_quote?: string | null
          exam_relevance?: string | null
          explanation?: string | null
          id?: string
          knowledge_unit_id?: string | null
          language?: string
          marks?: number
          negative_marks?: number
          options?: Json | null
          owner_user_id?: string | null
          question_text?: string
          question_type?: Database["public"]["Enums"]["question_type"]
          source_chunk_id?: string | null
          tags?: string[]
          topic_tag?: string | null
          validation_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "questions_document_chunk_id_fkey"
            columns: ["document_chunk_id"]
            isOneToOne: false
            referencedRelation: "document_chunks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_knowledge_unit_id_fkey"
            columns: ["knowledge_unit_id"]
            isOneToOne: false
            referencedRelation: "knowledge_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questions_source_chunk_id_fkey"
            columns: ["source_chunk_id"]
            isOneToOne: false
            referencedRelation: "scraped_chunks"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          answered_count: number | null
          answers: Json | null
          completed_at: string | null
          correct_count: number | null
          current_index: number
          deadline_at: string | null
          duration_seconds: number | null
          feedback: Json | null
          grading_version: number
          id: string
          max_score: number | null
          quiz_id: string
          score: number | null
          share_link_id: string | null
          started_at: string | null
          status: string
          submitted_at: string | null
          total_questions: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answered_count?: number | null
          answers?: Json | null
          completed_at?: string | null
          correct_count?: number | null
          current_index?: number
          deadline_at?: string | null
          duration_seconds?: number | null
          feedback?: Json | null
          grading_version?: number
          id?: string
          max_score?: number | null
          quiz_id: string
          score?: number | null
          share_link_id?: string | null
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          total_questions?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          answered_count?: number | null
          answers?: Json | null
          completed_at?: string | null
          correct_count?: number | null
          current_index?: number
          deadline_at?: string | null
          duration_seconds?: number | null
          feedback?: Json | null
          grading_version?: number
          id?: string
          max_score?: number | null
          quiz_id?: string
          score?: number | null
          share_link_id?: string | null
          started_at?: string | null
          status?: string
          submitted_at?: string | null
          total_questions?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_share_link_id_fkey"
            columns: ["share_link_id"]
            isOneToOne: false
            referencedRelation: "quiz_share_links"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          id: string
          order_index: number
          points: number
          question_id: string
          quiz_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_index: number
          points?: number
          question_id: string
          quiz_id: string
        }
        Update: {
          id?: string
          order_index?: number
          points?: number
          question_id?: string
          quiz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_share_events: {
        Row: {
          attempt_id: string | null
          created_at: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          quiz_id: string
          share_link_id: string
          user_id: string | null
          visitor_fingerprint: string | null
        }
        ComputedFields: never
        Insert: {
          attempt_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          quiz_id: string
          share_link_id: string
          user_id?: string | null
          visitor_fingerprint?: string | null
        }
        Update: {
          attempt_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          quiz_id?: string
          share_link_id?: string
          user_id?: string | null
          visitor_fingerprint?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_share_events_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "quiz_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_share_events_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_share_events_share_link_id_fkey"
            columns: ["share_link_id"]
            isOneToOne: false
            referencedRelation: "quiz_share_links"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_share_links: {
        Row: {
          access_mode: string
          allow_multiple_attempts: boolean
          allow_template_reuse: boolean
          created_at: string
          created_by: string
          expires_at: string | null
          id: string
          is_enabled: boolean
          max_participants: number | null
          quiz_id: string
          share_token: string
          show_results_after_submit: boolean
          updated_at: string
          visit_count: number
        }
        ComputedFields: never
        Insert: {
          access_mode?: string
          allow_multiple_attempts?: boolean
          allow_template_reuse?: boolean
          created_at?: string
          created_by: string
          expires_at?: string | null
          id?: string
          is_enabled?: boolean
          max_participants?: number | null
          quiz_id: string
          share_token: string
          show_results_after_submit?: boolean
          updated_at?: string
          visit_count?: number
        }
        Update: {
          access_mode?: string
          allow_multiple_attempts?: boolean
          allow_template_reuse?: boolean
          created_at?: string
          created_by?: string
          expires_at?: string | null
          id?: string
          is_enabled?: boolean
          max_participants?: number | null
          quiz_id?: string
          share_token?: string
          show_results_after_submit?: boolean
          updated_at?: string
          visit_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "quiz_share_links_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          created_at: string | null
          description: string | null
          difficulty: string
          document_id: string | null
          exam_type: Database["public"]["Enums"]["exam_type"] | null
          generation_metadata: NonNullable<Json>
          generation_version: number
          id: string
          is_template: boolean
          mode: string | null
          question_count: number | null
          source_type: string | null
          status: string
          subject: string | null
          time_limit_minutes: number | null
          time_limit_seconds: number | null
          title: string
          topic_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          difficulty?: string
          document_id?: string | null
          exam_type?: Database["public"]["Enums"]["exam_type"] | null
          generation_metadata?: NonNullable<Json>
          generation_version?: number
          id?: string
          is_template?: boolean
          mode?: string | null
          question_count?: number | null
          source_type?: string | null
          status?: string
          subject?: string | null
          time_limit_minutes?: number | null
          time_limit_seconds?: number | null
          title: string
          topic_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          difficulty?: string
          document_id?: string | null
          exam_type?: Database["public"]["Enums"]["exam_type"] | null
          generation_metadata?: NonNullable<Json>
          generation_version?: number
          id?: string
          is_template?: boolean
          mode?: string | null
          question_count?: number | null
          source_type?: string | null
          status?: string
          subject?: string | null
          time_limit_minutes?: number | null
          time_limit_seconds?: number | null
          title?: string
          topic_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quizzes_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      scraped_chunks: {
        Row: {
          char_count: number
          chunk_index: number
          content: string
          created_at: string
          id: string
          quiz_id: string
          source_id: string
          token_estimate: number
        }
        ComputedFields: never
        Insert: {
          char_count: number
          chunk_index: number
          content: string
          created_at?: string
          id?: string
          quiz_id: string
          source_id: string
          token_estimate: number
        }
        Update: {
          char_count?: number
          chunk_index?: number
          content?: string
          created_at?: string
          id?: string
          quiz_id?: string
          source_id?: string
          token_estimate?: number
        }
        Relationships: [
          {
            foreignKeyName: "scraped_chunks_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scraped_chunks_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "scraped_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      scraped_sources: {
        Row: {
          char_count: number | null
          chunk_count: number | null
          content: string | null
          domain: string
          id: string
          quiz_id: string
          scraped_at: string
          title: string | null
          topic: string
          url: string
        }
        ComputedFields: never
        Insert: {
          char_count?: number | null
          chunk_count?: number | null
          content?: string | null
          domain: string
          id?: string
          quiz_id: string
          scraped_at?: string
          title?: string | null
          topic: string
          url: string
        }
        Update: {
          char_count?: number | null
          chunk_count?: number | null
          content?: string | null
          domain?: string
          id?: string
          quiz_id?: string
          scraped_at?: string
          title?: string | null
          topic?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "scraped_sources_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      spaced_repetition_cards: {
        Row: {
          algorithm_version: number
          created_at: string
          ease_factor: number
          id: string
          interval_days: number
          last_rating: string | null
          last_reviewed_at: string | null
          next_review_at: string
          question_id: string
          repetitions: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          algorithm_version?: number
          created_at?: string
          ease_factor?: number
          id?: string
          interval_days?: number
          last_rating?: string | null
          last_reviewed_at?: string | null
          next_review_at?: string
          question_id: string
          repetitions?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          algorithm_version?: number
          created_at?: string
          ease_factor?: number
          id?: string
          interval_days?: number
          last_rating?: string | null
          last_reviewed_at?: string | null
          next_review_at?: string
          question_id?: string
          repetitions?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaced_repetition_cards_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["id"]
          },
        ]
      }
      support_queries: {
        Row: {
          created_at: string | null
          email: string
          full_name: string
          id: string
          ip: string | null
          message: string
          query_type: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          full_name: string
          id?: string
          ip?: string | null
          message: string
          query_type: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          ip?: string | null
          message?: string
          query_type?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      user_feedback: {
        Row: {
          comment: string
          created_at: string
          feedback_type: string
          id: string
          rating: number | null
          route: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment: string
          created_at?: string
          feedback_type?: string
          id?: string
          rating?: number | null
          route?: string | null
          user_id?: string | null
        }
        Update: {
          comment?: string
          created_at?: string
          feedback_type?: string
          id?: string
          rating?: number | null
          route?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      users: {
        Row: {
          address: string | null
          created_at: string | null
          email: string
          full_name: string
          id: string
          region: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string | null
          email: string
          full_name: string
          id: string
          region?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string | null
          email?: string
          full_name?: string
          id?: string
          region?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_document_with_chunks: {
        Args: {
          p_char_count: number
          p_chunks: Json
          p_content_hash: string
          p_content_text: string
          p_normalization_version: number
          p_original_filename: string
          p_page_count: number
          p_source_format: string
          p_title: string
          p_word_count: number
        }
        Returns: string
      }
      publish_paper: { Args: { p_paper_id: string }; Returns: undefined }
    }
    Enums: {
      difficulty_level: "easy" | "medium" | "hard"
      document_status: "uploading" | "processing" | "ready" | "failed"
      exam_type: "general" | "gate" | "jee" | "neet" | "upsc"
      question_type: "mcq" | "true_false" | "fill_blank"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      difficulty_level: ["easy", "medium", "hard"],
      document_status: ["uploading", "processing", "ready", "failed"],
      exam_type: ["general", "gate", "jee", "neet", "upsc"],
      question_type: ["mcq", "true_false", "fill_blank"],
    },
  },
} as const

