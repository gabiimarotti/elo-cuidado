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
    PostgrestVersion: '17.2'
  }
  public: {
    Tables: {
      busca_ativa: {
        Row: {
          codigo_paciente: string
          etapa_atual: string
          faixa_etaria: string
          id: string
          indicador_janela: string
          linha_cuidado: string
          microarea_id: string
          pin_acesso: string | null
          pin_demo: string
          prioridade: string
          status_busca_ativa: string
          status_event_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo_paciente: string
          etapa_atual: string
          faixa_etaria: string
          id?: string
          indicador_janela: string
          linha_cuidado: string
          microarea_id: string
          pin_acesso?: string | null
          pin_demo: string
          prioridade: string
          status_busca_ativa?: string
          status_event_at?: string | null
          updated_at?: string
        }
        Update: {
          codigo_paciente?: string
          etapa_atual?: string
          faixa_etaria?: string
          id?: string
          indicador_janela?: string
          linha_cuidado?: string
          microarea_id?: string
          pin_acesso?: string | null
          pin_demo?: string
          prioridade?: string
          status_busca_ativa?: string
          status_event_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      historico_visitas: {
        Row: {
          codigo_agente: string
          codigo_paciente: string
          created_at_device: string
          event_id: string
          microarea_id: string
          novo_status: string
          observacao_curta: string
          origem_offline: boolean
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          codigo_agente: string
          codigo_paciente: string
          created_at_device: string
          event_id: string
          microarea_id: string
          novo_status: string
          observacao_curta?: string
          origem_offline?: boolean
          synced_at?: string
        }
        Update: {
          codigo_agente?: string
          codigo_paciente?: string
          created_at_device?: string
          event_id?: string
          microarea_id?: string
          novo_status?: string
          observacao_curta?: string
          origem_offline?: boolean
          synced_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'historico_visitas_codigo_agente_fkey'
            columns: ['codigo_agente']
            isOneToOne: false
            referencedRelation: 'perfis_equipe'
            referencedColumns: ['codigo_agente']
          },
          {
            foreignKeyName: 'historico_visitas_codigo_paciente_fkey'
            columns: ['codigo_paciente']
            isOneToOne: false
            referencedRelation: 'busca_ativa'
            referencedColumns: ['codigo_paciente']
          },
        ]
      }
      lembretes_simulados: {
        Row: {
          codigo_agente: string
          codigo_paciente: string
          conteudo_previa: string
          created_at: string
          id: string
          microarea_id: string
          tipo_mensagem: string
        }
        ComputedFields: never
        Insert: {
          codigo_agente: string
          codigo_paciente: string
          conteudo_previa: string
          created_at?: string
          id: string
          microarea_id: string
          tipo_mensagem: string
        }
        Update: {
          codigo_agente?: string
          codigo_paciente?: string
          conteudo_previa?: string
          created_at?: string
          id?: string
          microarea_id?: string
          tipo_mensagem?: string
        }
        Relationships: [
          {
            foreignKeyName: 'lembretes_simulados_codigo_agente_fkey'
            columns: ['codigo_agente']
            isOneToOne: false
            referencedRelation: 'perfis_equipe'
            referencedColumns: ['codigo_agente']
          },
          {
            foreignKeyName: 'lembretes_simulados_codigo_paciente_fkey'
            columns: ['codigo_paciente']
            isOneToOne: false
            referencedRelation: 'busca_ativa'
            referencedColumns: ['codigo_paciente']
          },
        ]
      }
      perfis_equipe: {
        Row: {
          codigo_agente: string
          id: string
          microarea_id: string
          role: string
          ubs_nome: string
        }
        ComputedFields: never
        Insert: {
          codigo_agente: string
          id: string
          microarea_id: string
          role: string
          ubs_nome?: string
        }
        Update: {
          codigo_agente?: string
          id?: string
          microarea_id?: string
          role?: string
          ubs_nome?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      gerar_acesso_paciente: {
        Args: { p_codigo_paciente: string }
        Returns: Json
      }
      jornada_paciente: {
        Args: { p_codigo_paciente: string; p_pin_demo: string }
        Returns: Json
      }
      registrar_lembrete: {
        Args: {
          p_codigo_paciente: string
          p_conteudo_previa: string
          p_id: string
          p_tipo_mensagem: string
        }
        Returns: Json
      }
      registrar_visita: {
        Args: {
          p_codigo_paciente: string
          p_created_at_device: string
          p_event_id: string
          p_novo_status: string
          p_observacao_curta: string
          p_origem_offline: boolean
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
