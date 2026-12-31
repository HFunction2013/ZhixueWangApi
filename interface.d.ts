/**
 * ZhixueWangApi TypeScript declarations
 *
 * 鉴权说明：智学网手机端使用账号密码登录后获得的 `token` + `userId`，
 * 不是网页端 Cookie，也不是网页端 XToken。
 */
export interface ApiResponse<T = any> {
  /** HTTP-like status returned by the wrapper (200 on success) */
  status: number;
  /** Raw upstream Zhixuewang response body (contains errorCode / errorInfo / result / success) */
  body: T;
  /** Upstream response headers (currently empty placeholder) */
  headers: Record<string, any>;
}

export interface BaseParams {
  /** 登录接口返回的 token（/login 响应 body.token） */
  token?: string;
  /** 登录接口返回的用户 id（/login 响应 body.userId），用于生成 RC4 加密的 userId 请求头 */
  user_id?: string | number;
  /** user_id 的驼峰别名 */
  userId?: string | number;
  /** 家长账号查看孩子成绩时的子用户 id */
  children_id?: string;
  /** children_id 的驼峰别名 */
  childrenId?: string;
  /** 绕过服务端响应缓存 */
  no_cache?: string | number;
}

export interface LoginParams {
  /** 智学网登录账号（手机号/用户名） */
  login_name?: string;
  /** login_name 别名 */
  loginName?: string;
  /** 明文密码；API 内部按手机端 native 算法 RC4 加密后提交 */
  password: string;
  /** 登录类型（可选，例如 edc） */
  type?: string;
  /** 是否自动登录（可选） */
  auto_login?: string | number | boolean;
  /** auto_login 别名 */
  autoLogin?: string | number | boolean;
  /** 设备 id（可选，默认 ZHIXUE_DEVICE_ID 或 zhixuewang-api） */
  device_id?: string;
  deviceId?: string;
  /** 设备 mac（可选，默认 ZHIXUE_DEVICE_MAC 或 00:00:00:00:00:00） */
  device_mac?: string;
  deviceMac?: string;
}

export interface LoginResponseBody {
  errorCode: number;
  errorInfo?: string;
  success?: boolean;
  /** 上游 result；若为 JSON 字符串会自动解析为对象 */
  result: any;
  /** 登录成功时由本 API 补充：result.token */
  token?: string;
  /** 登录成功时由本 API 补充：result.id */
  userId?: string;
}

export interface LogoffParams extends BaseParams {
  custom_config?: string;
  customConfig?: string;
}

export interface ExamListParams extends BaseParams {
  report_type?: 'exam' | 'homework';
  reportType?: 'exam' | 'homework';
  page_index?: number | string;
  pageIndex?: number | string;
  page_size?: number | string;
  pageSize?: number | string;
  actual_position?: number | string;
  actualPosition?: number | string;
  exam_name?: string;
  examName?: string;
  subject_code?: string;
  subjectCode?: string;
}

export interface ExamParams extends BaseParams {
  exam_id: string;
  examId?: string;
}

export interface ExamPaperParams extends BaseParams {
  paper_id: string;
  paperId?: string;
}

export interface LevelTrendParams extends ExamParams {
  page_size?: number;
}

export interface PaperLevelTrendParams extends ExamPaperParams {
  page_size?: number;
}

export interface HomeworkListParams extends BaseParams {
  page_index?: number | string;
  page_size?: number | string;
  subject_code?: string;
  subjectCode?: string;
}

export interface LegacyExamListParams extends BaseParams {
  page_index?: number | string;
  page_size?: number | string;
  start_school_year?: string;
  end_school_year?: string;
}

export function login(params: LoginParams): Promise<ApiResponse<LoginResponseBody>>;
export function logoff(params: LogoffParams): Promise<ApiResponse>;
export function user_current(params: BaseParams): Promise<ApiResponse>;
export function user_account(params: BaseParams): Promise<ApiResponse>;
export function user_info(params: BaseParams): Promise<ApiResponse>;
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
export function legacy_recent_exam(params: { exam_id?: string; examId?: string; children_id?: string; token?: string; user_id?: string }): Promise<ApiResponse>;
export function legacy_report_main(params: ExamParams): Promise<ApiResponse>;
export function legacy_check_sheet(params: ExamPaperParams): Promise<ApiResponse>;
export function legacy_error_book(params: ExamPaperParams): Promise<ApiResponse>;
export function legacy_base_info(params: BaseParams): Promise<ApiResponse>;
export function createRequest(options: Record<string, any>): Promise<ApiResponse>;
export function buildMobileHeaders(options?: Record<string, any>): Record<string, string>;
export function startService(): Promise<any>;
export function getModulesDefinitions(modulesPath: string, specificRoute?: Record<string, string>, doRequire?: boolean): Promise<any[]>;
