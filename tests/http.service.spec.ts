import Axios, { AxiosRequestConfig } from 'axios';
import { firstValueFrom } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpService } from '../lib';

const createService = (adapter: AxiosRequestConfig['adapter']) =>
  new HttpService(Axios.create({ adapter }));

const respond = async (config: any) => ({
  data: 'ok',
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
});

describe('HttpService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should emit the response and complete', async () => {
    const service = createService(respond);

    const response = await firstValueFrom(service.get('http://localhost'));

    expect(response.data).toBe('ok');
  });

  it('should forward errors without logging them', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const error = new Error('request failed');
    const service = createService(() => Promise.reject(error));

    await expect(
      firstValueFrom(service.get('http://localhost')),
    ).rejects.toThrow('request failed');
    expect(log).not.toHaveBeenCalled();
  });

  it('should not mutate the config passed by the caller', async () => {
    const service = createService(respond);
    const config: AxiosRequestConfig = { headers: { 'x-test': '1' } };

    await firstValueFrom(service.get('http://localhost', config));

    expect(config).toEqual({ headers: { 'x-test': '1' } });
  });

  it('should cancel the request on unsubscribe', async () => {
    let requestConfig: any;
    const service = createService(config => {
      requestConfig = config;
      return new Promise(() => undefined);
    });

    const subscription = service.get('http://localhost').subscribe();
    await vi.waitFor(() => expect(requestConfig).toBeDefined());
    expect(requestConfig.cancelToken.reason).toBeUndefined();

    subscription.unsubscribe();

    expect(Axios.isCancel(requestConfig.cancelToken.reason)).toBe(true);
  });
});
