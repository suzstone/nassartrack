import { TestBed } from '@angular/core/testing';

import { FrameTickService } from './frame-tick.service';

describe('FrameTickService', () => {
	let service: FrameTickService;

	beforeEach(() => {
		TestBed.configureTestingModule({});
		service = TestBed.inject(FrameTickService);
	});

	it('should be created', () => {
		expect(service).toBeTruthy();
	});
});
