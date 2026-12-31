/**
 * ZhixueWangApi TypeScript declarations
 */
export interface ApiResponse<T = any> {
  /** HTTP-like status returned by the wrapper (200 on success) */
  status: number;
  /** Raw upstream Zhixuewang response body (contains errorCode / result) */
  body: T;
  /** Cookies set by upstream response */
  cookie: string[];
  headers: Record<string, any>;
}

export interface BaseParams {
  /** Session cookie string of zhixue.com (a=b; c=d) or JSON object */
  cookie?: string | Record<string, string>;
  /** Bypass server-side response cache */
  no_cache?: string | number;
}

export interface TokenParams extends BaseParams {}
export interface ExamListParams extends BaseParams {
  report_type?: 'exam' | 'homework';
  page_index?: number;
  page_size?: number;
  actual_position?: number;
}
export interface ExamParams extends BaseParams {
  exam_id: string;
}
export interface ExamPaperParams extends BaseParams {
  exam_id: string;
  paper_id: string;
}
export interface LevelTrendParams extends ExamParams {
  page_size?: number;
}
export interface PaperLevelTrendParams extends ExamPaperParams {
  page_size?: number;
}
export interface HomeworkListParams extends BaseParams {
  page_index?: number;
  page_size?: number;
  subject_code?: string;
}
export interface LegacyExamListParams extends BaseParams {
  page_index?: number;
  page_size?: number;
  start_school_year?: string;
  end_school_year?: string;
}

export function token(params: TokenParams): Promise<ApiResponse>;
export function user_current(params: BaseParams): Promise<ApiResponse>;
export function user_account(params: BaseParams): Promise<ApiResponse>;
export function user_info(params: TokenParams): Promise<ApiResponse>;
export function exam_list(params: ExamListParams): Promise<ApiResponse>;
export function exam_report_main(params: ExamParams): Promise<ApiResponse>;
export function exam_check_sheet(params: ExamPaperParams): Promise<ApiResponse>;
export function exam_subject_diagnosis(params: ExamParams): Promise<ApiResponse>;
export function exam_paper_analysis(params: ExamPaperParams): Promise<ApiResponse>;
export function exam_points(params: ExamPaperParams): Promise<ApiResponse>;
export function exam_level_trend(params: LevelTrendParams): Promise<ApiResponse>;
export function paper_level_trend(params: PaperLevelTrendParams): Promise<ApiResponse>;
export function homework_list(params: HomeworkListParams): Promise<ApiResponse>;
export function legacy_academic_year(params: BaseParams): Promise<ApiResponse>;
export function legacy_exam_list(params: LegacyExamListParams): Promise<ApiResponse>;
export function legacy_recent_exam(params: LegacyExamListParams): Promise<ApiResponse>;
export function legacy_report_main(params: ExamParams): Promise<ApiResponse>;
export function legacy_check_sheet(params: ExamPaperParams): Promise<ApiResponse>;
export function legacy_error_book(params: ExamPaperParams): Promise<ApiResponse>;
export function legacy_base_info(params: TokenParams): Promise<ApiResponse>;
export function createRequest(options: Record<string, any>): Promise<ApiResponse>;
export function startService(): Promise<any>;
export function getModulesDefinitions(modulesPath: string, specificRoute?: Record<string, string>, doRequire?: boolean): Promise<any[]>;
